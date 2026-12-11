import Cocoa
import WebKit

private final class KeyablePanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
}

private final class PassivePanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

@MainActor
final class OverlayController {
    private weak var bridgeDelegate: WebBridgeDelegate?
    private var windows: [NSWindow] = []
    private var hosts: [WebViewHost] = []
    private var toastWindows: [NSWindow] = []
    private var toastHosts: [WebViewHost] = []
    private var postcardWindow: PassivePanel?
    private var postcardHost: WebViewHost?
    private var escMonitor: Any?
    private var sealedGlobalMonitor: Any?
    private var sealedLocalMonitor: Any?
    private var sealedLastMousePoint: NSPoint?
    private var sealedTravelPx: CGFloat = 0
    private var sealedLastMoveUptime: TimeInterval = 0
    private var sealedDisplayQuietUntilUptime: TimeInterval = 0
    private var sealedWakeTriggered: Bool = false
    private var hideGeneration: Int = 0

    private var previousApp: NSRunningApplication?
    private var lastExternalApp: NSRunningApplication?
    private var activePresentationKey: String?
    private var lastPhase: String = "working"
    private var lastQuietSealPending: Bool = false
    private var lastSnapshotJSON: String?
    private var worldSeed: UInt32 = UInt32.random(in: 1...(UInt32.max - 1))
    private var worldOriginMs: Int64 = Int64(Date().timeIntervalSince1970 * 1000)
    var onEscKey: (() -> Void)?
    var onSealedWakeInput: ((Bool) -> Bool)?

    init(bridgeDelegate: WebBridgeDelegate) {
        self.bridgeDelegate = bridgeDelegate
        if let front = NSWorkspace.shared.frontmostApplication,
           front.bundleIdentifier != Bundle.main.bundleIdentifier {
            self.lastExternalApp = front
        }
        NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification,
            object: nil,
            queue: .main
        ) { [weak self] note in
            guard let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
                  app.bundleIdentifier != Bundle.main.bundleIdentifier else {
                return
            }
            Task { @MainActor in
                self?.lastExternalApp = app
            }
        }
        NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                guard let self else { return }
                let now = ProcessInfo.processInfo.systemUptime
                self.sealedDisplayQuietUntilUptime = now + 1.5
                self.sealedLastMousePoint = NSEvent.mouseLocation
                self.sealedLastMoveUptime = now
                self.sealedTravelPx = 0
                guard let key = self.activePresentationKey,
                      let snapJSON = self.lastSnapshotJSON else { return }
                self.rebuildWindows(forKey: key, snapshotJSON: snapJSON, keepWorldClock: true)
            }
        }
        NotificationCenter.default.addObserver(
            forName: NSApplication.didResignActiveNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.ensureProtectedOverlayVisible()
            }
        }
    }

    func ensureProtectedOverlayVisible() {
        guard activePresentationKey == "break:fullscreen",
              (lastPhase == "resting" || lastPhase == "sealed"),
              !windows.isEmpty else { return }
        for win in windows {
            win.level = .screenSaver
            win.orderFrontRegardless()
        }
    }

    func update(snapshot: [String: Any], snapshotJSON: String) {
        lastSnapshotJSON = snapshotJSON
        let phase = snapshot["phase"] as? String ?? "working"
        let mode = snapshot["presentationMode"] as? String ?? "fullscreen"
        let quietSealPending = snapshot["quietSealPending"] as? Bool ?? false
        let toastMsg = snapshot["toastMessage"] as? String
        let prevPhase = lastPhase
        let prevQuietPending = lastQuietSealPending
        lastPhase = phase
        lastQuietSealPending = quietSealPending

        if let msg = toastMsg, !msg.isEmpty {
            showToast(snapshotJSON: snapshotJSON)
        } else {
            hideToast()
        }

        let desiredKey: String?
        if phase == "pre_alert" {
            desiredKey = "pre_alert"
        } else if phase == "sealed" {
            desiredKey = "break:fullscreen"
        } else if phase == "resting" {
            desiredKey = "break:\(mode)"
        } else {
            desiredKey = nil
        }

        if desiredKey == nil {
            removeSealedWakeMonitor()
            if activePresentationKey != nil {
                hideAll(restoreFocus: true, peakEndFade: false, thawFrost: false, fastDismiss: true)
            }
            return
        }

        // Hide weekend postcard cleanly if a real break or pre-alert begins
        hideWeeklyPostcard(immediate: true)

        if desiredKey != activePresentationKey {
            rebuildWindows(
                forKey: desiredKey!,
                snapshotJSON: snapshotJSON,
                keepWorldClock: false,
                gentleSealFade: quietSealPending
            )
        } else {
            if phase == "sealed" && prevPhase != "sealed" {
                worldSeed = UInt32.random(in: 1...(UInt32.max - 1))
                worldOriginMs = Int64(Date().timeIntervalSince1970 * 1000)
                hosts.forEach { $0.syncWorldEpoch(seed: worldSeed, originMs: worldOriginMs) }
            }
            if prevQuietPending && !quietSealPending && phase == "sealed" {
                windows.forEach { $0.ignoresMouseEvents = false }
            }
            hosts.forEach { $0.pushSnapshotJSON(snapshotJSON) }
        }

        if phase == "sealed" {
            installSealedWakeMonitorIfNeeded()
        } else {
            removeSealedWakeMonitor()
        }
    }

    func hideAll(
        restoreFocus: Bool,
        peakEndFade: Bool,
        thawFrost: Bool = false,
        cancelGentleSeal: Bool = false,
        fastDismiss: Bool = false
    ) {
        activePresentationKey = nil
        lastQuietSealPending = false
        removeEscMonitor()
        removeSealedWakeMonitor()

        let currentWindows = windows
        let currentHosts = hosts
        let appToRestore = previousApp
        if restoreFocus {
            previousApp = nil
        }

        windows = []
        hosts = []

        guard !currentWindows.isEmpty else { return }

        // Restore focus immediately before/as the veil dissolves so user can resume typing seamlessly
        if restoreFocus {
            restorePreviousAppFocus(appToRestore)
        }

        if fastDismiss || cancelGentleSeal {
            // Crisp single-layer composited window dismiss (140ms) without calling prepareFadeOut():
            // keeps WebView content and NSVisualEffectView backdrop locked together so zero naked frosted-glass afterimage lingers!
            hideGeneration += 1
            currentWindows.forEach { $0.ignoresMouseEvents = true }
            let dur: TimeInterval = fastDismiss ? 0.14 : 0.22
            var finished = false
            var retainedHosts: [WebViewHost]? = currentHosts
            let finalizeFast: @MainActor () -> Void = {
                guard !finished else { return }
                finished = true
                currentWindows.forEach {
                    $0.alphaValue = 0.0
                    $0.orderOut(nil)
                }
                retainedHosts = nil
                _ = retainedHosts
            }
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = dur
                ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                currentWindows.forEach { $0.animator().alphaValue = 0.0 }
            }, completionHandler: {
                Task { @MainActor in
                    finalizeFast()
                }
            })
            DispatchQueue.main.asyncAfter(deadline: .now() + dur + 0.08) {
                Task { @MainActor in
                    finalizeFast()
                }
            }
            return
        }

        if peakEndFade || thawFrost {
            // Single-layer composited window fade (no inner CSS .fading-out stripping):
            // keeps warm backdrop and NSVisualEffectView locked together so naked gray frosted glass never flashes!
            hideGeneration += 1
            if thawFrost {
                currentHosts.forEach { $0.startThaw() }
            }
            currentWindows.forEach { $0.ignoresMouseEvents = true }
            let dur: TimeInterval = thawFrost ? 0.36 : 0.42
            var finished = false
            var retainedHosts: [WebViewHost]? = currentHosts
            let finalizeHide: @MainActor () -> Void = {
                guard !finished else { return }
                finished = true
                currentWindows.forEach {
                    $0.alphaValue = 0.0
                    $0.orderOut(nil)
                }
                retainedHosts = nil
                _ = retainedHosts
            }
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = dur
                ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                currentWindows.forEach { $0.animator().alphaValue = 0.0 }
            }, completionHandler: {
                Task { @MainActor in
                    finalizeHide()
                }
            })
            DispatchQueue.main.asyncAfter(deadline: .now() + dur + 0.12) {
                Task { @MainActor in
                    finalizeHide()
                }
            }
        } else {
            currentWindows.forEach { $0.orderOut(nil) }
        }
    }

    private func captureFrontmostAppIfNeeded() {
        if let front = NSWorkspace.shared.frontmostApplication,
           front.bundleIdentifier != Bundle.main.bundleIdentifier {
            previousApp = front
            lastExternalApp = front
        } else if let ext = lastExternalApp, !ext.isTerminated {
            previousApp = ext
        }
    }

    private func restorePreviousAppFocus(_ app: NSRunningApplication?) {
        guard let app, !app.isTerminated else { return }
        if #available(macOS 14.0, *) {
            app.activate()
        } else {
            app.activate(options: .activateIgnoringOtherApps)
        }
    }

    private func systemPrimaryScreen() -> NSScreen? {
        let screens = NSScreen.screens
        let mainID = CGMainDisplayID()
        return screens.first { scr in
            guard let num = scr.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else {
                return false
            }
            return CGDirectDisplayID(num.uint32Value) == mainID
        } ?? screens.first
    }

    private func rebuildWindows(
        forKey key: String,
        snapshotJSON: String,
        keepWorldClock: Bool = false,
        gentleSealFade: Bool = false
    ) {
        // Tear down prior overlay windows cleanly
        windows.forEach { $0.orderOut(nil) }
        windows = []
        hosts = []
        removeEscMonitor()

        activePresentationKey = key
        let screens = NSScreen.screens
        guard let mainScreen = systemPrimaryScreen() else { return }

        if !keepWorldClock {
            worldSeed = UInt32.random(in: 1...(UInt32.max - 1))
            worldOriginMs = Int64(Date().timeIntervalSince1970 * 1000)
        }

        // Calm Technology & Cognitive Load Principle:
        // Lightweight non-fullscreen capsules/cards appear ONLY on the active screen where the user's cursor/eyes are.
        if key == "pre_alert" {
            let panel = makeTopCapsulePanel(
                screen: mainScreen,
                width: 516,
                height: 54,
                role: "pre_alert",
                snapshotJSON: snapshotJSON
            )
            windows.append(panel)
            return
        }

        if key == "break:corner_card" {
            let width: CGFloat = 348
            let height: CGFloat = 152
            let vf = mainScreen.visibleFrame
            let frame = NSRect(
                x: vf.maxX - width - 20,
                y: vf.minY + 20,
                width: width,
                height: height
            )
            let panel = PassivePanel(
                contentRect: frame,
                styleMask: [.borderless, .nonactivatingPanel],
                backing: .buffered,
                defer: false
            )
            configureFloatingPanel(panel, cornerRadius: 16, material: .hudWindow)
            panel.level = .statusBar
            panel.setFrame(frame, display: true)
            let host = attachWebView(to: panel, role: "corner_card", snapshotJSON: snapshotJSON)
            hosts.append(host)
            fadeInWindow(panel, duration: 0.35)
            windows.append(panel)
            installEscMonitor()
            return
        }

        if key == "break:edge_glow" {
            let pillWidth: CGFloat = 440
            let pillHeight: CGFloat = 56
            for screen in screens {
                let win = NSWindow(
                    contentRect: screen.frame,
                    styleMask: [.borderless],
                    backing: .buffered,
                    defer: false
                )
                win.isOpaque = false
                win.backgroundColor = .clear
                win.hasShadow = false
                win.ignoresMouseEvents = true
                win.isReleasedWhenClosed = false
                win.level = .floating
                win.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
                win.setFrame(screen.frame, display: true)
                let host = WebViewHost(
                    pageName: "overlay",
                    queryItems: [URLQueryItem(name: "role", value: "edge_frame")],
                    delegate: bridgeDelegate
                )
                host.webView.frame = win.contentView?.bounds ?? .zero
                host.webView.autoresizingMask = [.width, .height]
                win.contentView?.addSubview(host.webView)
                host.pushSnapshotJSON(snapshotJSON)
                fadeInWindow(win, duration: 0.45)
                windows.append(win)
                hosts.append(host)

                if screen == mainScreen {
                    let vf = screen.visibleFrame
                    let pillFrame = NSRect(
                        x: vf.midX - pillWidth / 2,
                        y: vf.minY + 26,
                        width: pillWidth,
                        height: pillHeight
                    )
                    let pillPanel = PassivePanel(
                        contentRect: pillFrame,
                        styleMask: [.borderless, .nonactivatingPanel],
                        backing: .buffered,
                        defer: false
                    )
                    configureFloatingPanel(pillPanel, cornerRadius: 28, material: .hudWindow)
                    pillPanel.level = .statusBar
                    pillPanel.setFrame(pillFrame, display: true)
                    let pillHost = attachWebView(to: pillPanel, role: "edge_pill", snapshotJSON: snapshotJSON)
                    hosts.append(pillHost)
                    fadeInWindow(pillPanel, duration: 0.35)
                    windows.append(pillPanel)
                }
            }
            installEscMonitor()
            return
        }

        // Default: break:fullscreen & Stage-2 Sealed Mode
        // Compute unified panoramic desktop coordinate space (top-down CSS points) across all physical displays!
        let minX = screens.map(\.frame.minX).min() ?? 0
        let maxX = screens.map(\.frame.maxX).max() ?? 1440
        let minY = screens.map(\.frame.minY).min() ?? 0
        let maxY = screens.map(\.frame.maxY).max() ?? 900
        let worldW = max(1, Int((maxX - minX).rounded()))
        let worldH = max(1, Int((maxY - minY).rounded()))

        let screenTokens: [String] = screens.map { scr in
            let vx = Int((scr.frame.minX - minX).rounded())
            let vy = Int((maxY - scr.frame.maxY).rounded())
            let vw = max(1, Int(scr.frame.width.rounded()))
            let vh = max(1, Int(scr.frame.height.rounded()))
            let p = (scr == mainScreen) ? 1 : 0
            return "\(vx)_\(vy)_\(vw)_\(vh)_\(p)"
        }
        let screensJoined = screenTokens.joined(separator: ",")

        captureFrontmostAppIfNeeded()
        for screen in screens {
            let isPrimary = (screen == mainScreen)
            let vx = Int((screen.frame.minX - minX).rounded())
            let vy = Int((maxY - screen.frame.maxY).rounded())
            let vw = max(1, Int(screen.frame.width.rounded()))
            let vh = max(1, Int(screen.frame.height.rounded()))

            let win = KeyablePanel(
                contentRect: screen.frame,
                styleMask: [.borderless],
                backing: .buffered,
                defer: false
            )
            win.isOpaque = false
            win.backgroundColor = .clear
            win.hasShadow = false
            win.hidesOnDeactivate = false
            win.isReleasedWhenClosed = false
            win.acceptsMouseMovedEvents = true
            win.level = .screenSaver
            win.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
            win.setFrame(screen.frame, display: true)

            let vfx = WebViewHost.makeFrostedContainer(cornerRadius: 0, material: .fullScreenUI)
            vfx.frame = win.contentView?.bounds ?? .zero
            vfx.autoresizingMask = [.width, .height]
            win.contentView?.addSubview(vfx)

            let queryItems: [URLQueryItem] = [
                URLQueryItem(name: "role", value: "fullscreen"),
                URLQueryItem(name: "primary", value: isPrimary ? "1" : "0"),
                URLQueryItem(name: "vx", value: String(vx)),
                URLQueryItem(name: "vy", value: String(vy)),
                URLQueryItem(name: "vw", value: String(vw)),
                URLQueryItem(name: "vh", value: String(vh)),
                URLQueryItem(name: "ww", value: String(worldW)),
                URLQueryItem(name: "wh", value: String(worldH)),
                URLQueryItem(name: "seed", value: String(worldSeed)),
                URLQueryItem(name: "t0", value: String(worldOriginMs)),
                URLQueryItem(name: "screens", value: screensJoined)
            ]

            let vpJSON = """
            {"isPrimary":\(isPrimary ? "true" : "false"),"vx":\(vx),"vy":\(vy),"vw":\(vw),"vh":\(vh),"ww":\(worldW),"wh":\(worldH),"seed":\(worldSeed),"originMs":\(worldOriginMs),"screens":"\(screensJoined)"}
            """
            let host = WebViewHost(
                pageName: "overlay",
                queryItems: queryItems,
                delegate: bridgeDelegate
            )
            host.webView.frame = vfx.bounds
            host.webView.autoresizingMask = [.width, .height]
            vfx.addSubview(host.webView)
            host.pushViewportConfigJSON(vpJSON)
            host.pushSnapshotJSON(snapshotJSON)

            win.alphaValue = 0.0
            if gentleSealFade {
                // Non-activating, click-through 6s slow breathing mist fade-in (~24% at 3s, 100% at 6s):
                // preserves user's active IDE/editor keyboard focus and scroll/click stream if still thinking at desk!
                win.ignoresMouseEvents = true
                win.orderFrontRegardless()
                NSAnimationContext.runAnimationGroup { ctx in
                    ctx.duration = 6.0
                    ctx.timingFunction = CAMediaTimingFunction(controlPoints: 0.55, 0.03, 0.45, 1.0)
                    win.animator().alphaValue = 1.0
                }
            } else {
                win.orderFrontRegardless()
                if isPrimary {
                    if #available(macOS 14.0, *) {
                        NSApp.activate()
                    } else {
                        NSApp.activate(ignoringOtherApps: true)
                    }
                    win.makeKeyAndOrderFront(nil)
                }
                NSAnimationContext.runAnimationGroup { ctx in
                    ctx.duration = 0.55
                    ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                    win.animator().alphaValue = 1.0
                }
            }

            windows.append(win)
            hosts.append(host)
        }
        installEscMonitor()
    }

    private func makeTopCapsulePanel(
        screen: NSScreen,
        width: CGFloat,
        height: CGFloat,
        role: String,
        snapshotJSON: String
    ) -> PassivePanel {
        let vf = screen.visibleFrame
        let frame = NSRect(
            x: vf.midX - width / 2,
            y: vf.maxY - height - 16,
            width: width,
            height: height
        )
        let panel = PassivePanel(
            contentRect: frame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        configureFloatingPanel(panel, cornerRadius: height / 2, material: .hudWindow)
        panel.level = .statusBar
        panel.setFrame(frame, display: true)
        let host = attachWebView(to: panel, role: role, snapshotJSON: snapshotJSON)
        hosts.append(host)
        fadeInWindow(panel, duration: 0.28)
        return panel
    }

    private func configureFloatingPanel(
        _ panel: NSPanel,
        cornerRadius: CGFloat,
        material: NSVisualEffectView.Material
    ) {
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isReleasedWhenClosed = false
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        let vfx = WebViewHost.makeFrostedContainer(cornerRadius: cornerRadius, material: material)
        vfx.frame = panel.contentView?.bounds ?? .zero
        vfx.autoresizingMask = [.width, .height]
        panel.contentView?.addSubview(vfx)
    }

    private func attachWebView(to panel: NSPanel, role: String, snapshotJSON: String) -> WebViewHost {
        let host = WebViewHost(
            pageName: "overlay",
            queryItems: [URLQueryItem(name: "role", value: role)],
            delegate: bridgeDelegate
        )
        if let container = panel.contentView?.subviews.first {
            host.webView.frame = container.bounds
            host.webView.autoresizingMask = [.width, .height]
            container.addSubview(host.webView)
        }
        host.pushSnapshotJSON(snapshotJSON)
        return host
    }

    private func fadeInWindow(_ win: NSWindow, duration: TimeInterval) {
        win.alphaValue = 0.0
        win.orderFrontRegardless()
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = duration
            ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
            win.animator().alphaValue = 1.0
        }
    }

    private func showToast(snapshotJSON: String) {
        if !toastWindows.isEmpty {
            toastHosts.forEach { $0.pushSnapshotJSON(snapshotJSON) }
            toastWindows.forEach { $0.orderFrontRegardless() }
            return
        }
        let width: CGFloat = 410
        let height: CGFloat = 46
        guard let targetScreen = systemPrimaryScreen() else { return }
        let vf = targetScreen.visibleFrame
        let frame = NSRect(
            x: vf.midX - width / 2,
            y: vf.maxY - height - 18,
            width: width,
            height: height
        )
        let panel = PassivePanel(
            contentRect: frame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        configureFloatingPanel(panel, cornerRadius: 23, material: .hudWindow)
        panel.ignoresMouseEvents = true
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.screenSaver.rawValue + 1)
        panel.setFrame(frame, display: true)
        let host = attachWebView(to: panel, role: "toast", snapshotJSON: snapshotJSON)
        toastWindows.append(panel)
        toastHosts.append(host)
        fadeInWindow(panel, duration: 0.28)
    }

    private func hideToast() {
        guard !toastWindows.isEmpty else { return }
        let current = toastWindows
        toastWindows = []
        toastHosts = []
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.35
            current.forEach { $0.animator().alphaValue = 0.0 }
        }, completionHandler: {
            Task { @MainActor in
                current.forEach { $0.orderOut(nil) }
            }
        })
    }

    // MARK: - Weekend Companion Corner Postcard (Borderless Transparent Desktop Stage)

    func showWeeklyPostcard(snapshotJSON: String, postcardJSON: String) {
        hideWeeklyPostcard(immediate: true)
        guard activePresentationKey == nil,
              let screen = systemPrimaryScreen() else { return }

        let width: CGFloat = 432
        let height: CGFloat = 228
        let vf = screen.visibleFrame
        // Flush to the right edge of visibleFrame so the companion emerges directly from the screen bezel
        let frame = NSRect(
            x: vf.maxX - width,
            y: vf.minY + 18,
            width: width,
            height: height
        )

        let panel = PassivePanel(
            contentRect: frame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .statusBar
        panel.hidesOnDeactivate = false
        panel.isReleasedWhenClosed = false
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        panel.setFrame(frame, display: true)

        let host = WebViewHost(
            pageName: "overlay",
            queryItems: [URLQueryItem(name: "role", value: "weekly_postcard")],
            delegate: bridgeDelegate
        )
        host.webView.frame = panel.contentView?.bounds ?? NSRect(origin: .zero, size: frame.size)
        host.webView.autoresizingMask = [.width, .height]
        panel.contentView?.addSubview(host.webView)
        host.pushSnapshotJSON(snapshotJSON)
        host.pushPostcardJSON(postcardJSON)

        panel.alphaValue = 1.0
        panel.orderFrontRegardless()
        self.postcardWindow = panel
        self.postcardHost = host
    }

    func hideWeeklyPostcard(immediate: Bool = false) {
        guard let win = postcardWindow else { return }
        postcardWindow = nil
        postcardHost = nil
        if immediate {
            win.orderOut(nil)
            return
        }
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.28
            ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
            win.animator().alphaValue = 0.0
        }, completionHandler: {
            Task { @MainActor in
                win.orderOut(nil)
            }
        })
    }

    private func installEscMonitor() {
        removeEscMonitor()
        escMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            if event.keyCode == 53 { // Escape
                self?.onEscKey?()
                return nil
            }
            return event
        }
    }

    private func removeEscMonitor() {
        if let monitor = escMonitor {
            NSEvent.removeMonitor(monitor)
            escMonitor = nil
        }
    }

    private func installSealedWakeMonitorIfNeeded() {
        if sealedGlobalMonitor != nil || sealedLocalMonitor != nil {
            return
        }
        sealedLastMousePoint = NSEvent.mouseLocation
        sealedTravelPx = 0
        sealedLastMoveUptime = ProcessInfo.processInfo.systemUptime
        sealedWakeTriggered = false

        let mask: NSEvent.EventTypeMask = [
            .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged,
            .leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel,
            .keyDown, .flagsChanged
        ]
        sealedGlobalMonitor = NSEvent.addGlobalMonitorForEvents(matching: mask) { [weak self] event in
            Task { @MainActor in
                self?.processSealedWakeEvent(event)
            }
        }
        sealedLocalMonitor = NSEvent.addLocalMonitorForEvents(matching: mask) { [weak self] event in
            self?.processSealedWakeEvent(event)
            return event
        }
    }

    private func removeSealedWakeMonitor() {
        if let gm = sealedGlobalMonitor {
            NSEvent.removeMonitor(gm)
            sealedGlobalMonitor = nil
        }
        if let lm = sealedLocalMonitor {
            NSEvent.removeMonitor(lm)
            sealedLocalMonitor = nil
        }
        sealedLastMousePoint = nil
        sealedTravelPx = 0
        sealedWakeTriggered = false
    }

    private func processSealedWakeEvent(_ event: NSEvent) {
        guard !sealedWakeTriggered else { return }
        switch event.type {
        case .leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel, .keyDown:
            if onSealedWakeInput?(false) == true {
                sealedWakeTriggered = true
            }
        case .flagsChanged:
            guard !event.modifierFlags.intersection([.shift, .control, .option, .command]).isEmpty else { return }
            if onSealedWakeInput?(false) == true {
                sealedWakeTriggered = true
            }
        case .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            let now = ProcessInfo.processInfo.systemUptime
            let pt = NSEvent.mouseLocation
            if now < sealedDisplayQuietUntilUptime {
                sealedLastMousePoint = pt
                sealedLastMoveUptime = now
                sealedTravelPx = 0
                return
            }
            guard let prev = sealedLastMousePoint else {
                sealedLastMousePoint = pt
                sealedLastMoveUptime = now
                return
            }
            if (now - sealedLastMoveUptime) > 2.5 {
                sealedTravelPx = 0
            }
            let step = hypot(pt.x - prev.x, pt.y - prev.y)
            sealedLastMousePoint = pt
            sealedLastMoveUptime = now
            guard step >= 1.0 else { return }
            sealedTravelPx += step
            let wakeThreshold: CGFloat = lastQuietSealPending ? 4.0 : 8.0
            if sealedTravelPx >= wakeThreshold {
                if onSealedWakeInput?(true) == true {
                    sealedWakeTriggered = true
                } else {
                    sealedTravelPx = 0
                }
            }
        default:
            break
        }
    }
}
