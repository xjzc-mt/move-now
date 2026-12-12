import Cocoa
import Carbon
import WebKit
import IOKit.pwr_mgt

private var gHotKeyAppDelegate: AppDelegate?

private func moveNowHotKeyHandler(
    nextHandler: EventHandlerCallRef?,
    theEvent: EventRef?,
    userData: UnsafeMutableRawPointer?
) -> OSStatus {
    var hotKeyID = EventHotKeyID()
    let status = GetEventParameter(
        theEvent,
        EventParamName(kEventParamDirectObject),
        EventParamType(typeEventHotKeyID),
        nil,
        MemoryLayout<EventHotKeyID>.size,
        nil,
        &hotKeyID
    )
    let id = (status == noErr) ? hotKeyID.id : 1
    Task { @MainActor in
        if id == 2 {
            gHotKeyAppDelegate?.handleEscFromOverlay()
        } else {
            gHotKeyAppDelegate?.triggerRestShortcut()
        }
    }
    return noErr
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WebBridgeDelegate {
    private var statusItem: NSStatusItem!
    private var popover: NSPopover!
    private var popoverHost: WebViewHost?

    private var welcomeWindow: NSWindow?
    private var welcomeHost: WebViewHost?

    private var prefsWindow: NSWindow?
    private var prefsHost: WebViewHost?
    private var restorePrefsAfterPreview: Bool = false

    private var insightsWindow: NSWindow?
    private var insightsHost: WebViewHost?
    private var lastInsightsPushUptime: TimeInterval = 0

    private var activityMonitor: ActivityMonitor!
    private var optionalLabMonitor: OptionalLabMonitor!
    private var engineHost: EngineHost!
    private var overlayController: OverlayController!
    private var telemetryRecorder: TelemetryRecorder!
    private var updateManager: UpdateManager!
    private var lastSensorReading: SensorReading?
    private var lastLabSample: LabSample?
    private var tickTimer: DispatchSourceTimer?
    private var hotKeyRef: EventHotKeyRef?
    private var escHotKeyRef: EventHotKeyRef?
    private var lastEscActionUptime: TimeInterval = 0
    private var activityAssertion: NSObjectProtocol?
    private var sleepAssertionID: IOPMAssertionID?
    private var sleepAssertionMode: String = "none"

    private var lastDndState: Bool = false
    private var lastAvoidingState: Bool = false
    private var lastAvoidingReason: String = ""
    private var lastHasUpdateBadge: Bool = false
    private var lastUpdateBadgeVer: String = ""
    private var lastLoggedPhase: String = ""
    private var lastLoggedAvoiding: Bool = false
    private var lastLoggedAvoidingApp: String = ""
    private var lastLoggedLocked: Bool = false
    private var lastLoggedDnd: Bool = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        // Prevent macOS App Nap & timer coalescing while still allowing idle system sleep
        activityAssertion = ProcessInfo.processInfo.beginActivity(
            options: [.userInitiatedAllowingIdleSystemSleep, .latencyCritical],
            reason: "Keep MoveNow break rhythm timer accurate"
        )
        appendLog("launch")

        activityMonitor = ActivityMonitor()
        optionalLabMonitor = OptionalLabMonitor()
        telemetryRecorder = TelemetryRecorder()
        engineHost = EngineHost(fallbackWorkElapsedSec: telemetryRecorder.activeOngoingWorkSeedSec())
        updateManager = UpdateManager()
        updateManager.onStateChange = { [weak self] json in
            guard let self else { return }
            self.popoverHost?.pushUpdateStateJSON(json)
            self.prefsHost?.pushUpdateStateJSON(json)
            if self.statusItem != nil {
                self.updateStatusIcon(snapshot: self.engineHost.currentSnapshot().dict)
            }
        }
        updateManager.onPrepareForRestart = { [weak self] in
            guard let self else { return }
            self.appendLog("update=prepareForRestart v\(self.updateManager.availableVersion)")
            self.tickTimer?.cancel()
            self.tickTimer = nil
            self.syncFullscreenEscCapture(active: false)
            self.engineHost?.flushPersistence()
            self.telemetryRecorder?.flushNow()
            self.releaseSleepAssertion()
        }
        overlayController = OverlayController(bridgeDelegate: self)
        overlayController.onEscKey = { [weak self] in
            self?.handleEscAction()
        }
        overlayController.onSealedWakeInput = { [weak self] allowPointerMove in
            guard let self else { return false }
            let phase = self.engineHost.currentSnapshot().dict["phase"] as? String ?? ""
            guard phase == "sealed", self.activityMonitor.hasGenuineSealedWakeInput(allowPointerMove: allowPointerMove) else { return false }
            self.runEngineAction { self.engineHost.wakeFromReturn() }
            return true
        }

        setupStatusItem()
        setupPopover()
        registerGlobalHotKey()

        let initial = engineHost.currentSnapshot()
        updateStatusIcon(snapshot: initial.dict)

        let settings = initial.dict["settings"] as? [String: Any]
        let onboarded = settings?["hasCompletedOnboarding"] as? Bool ?? false
        if !onboarded {
            showWelcomeWindow(snapshotJSON: initial.json)
        }

        let autoUpdateOn = settings?["autoCheckUpdates"] as? Bool ?? true
        let autoInstallOn = settings?["autoInstallUpdates"] as? Bool ?? true
        updateManager.startAutoCheckIfEnabled(autoUpdateOn, autoInstall: autoInstallOn)

        startTickLoop()
    }

    func applicationWillTerminate(_ notification: Notification) {
        tickTimer?.cancel()
        tickTimer = nil
        syncFullscreenEscCapture(active: false)
        engineHost?.flushPersistence()
        telemetryRecorder?.flushNow()
        releaseSleepAssertion()
    }

    private func isFullscreenOverlayProtected() -> Bool {
        let snap = engineHost?.currentSnapshot().dict ?? [:]
        let phase = snap["phase"] as? String ?? "working"
        let mode = snap["presentationMode"] as? String ?? "fullscreen"
        return phase == "sealed" || (phase == "resting" && mode == "fullscreen")
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if isFullscreenOverlayProtected() {
            overlayController?.ensureProtectedOverlayVisible()
            return true
        }
        if let welcome = welcomeWindow, welcome.isVisible {
            welcome.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return true
        }
        if let prefs = prefsWindow, prefs.isVisible {
            prefs.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return true
        }
        if let ins = insightsWindow, ins.isVisible {
            ins.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return true
        }
        if let pop = popover, !pop.isShown {
            togglePopover(nil)
        }
        return true
    }

    // MARK: - Status Item & Popover

    private func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let button = statusItem.button {
            button.target = self
            button.action = #selector(handleStatusItemClick(_:))
            button.sendAction(on: [.leftMouseUp, .rightMouseUp])
            button.toolTip = "MoveNow · 右键立即放松"
            button.image = drawStatusIcon(dnd: false, avoiding: false)
        }
    }

    @objc func handleStatusItemClick(_ sender: Any?) {
        let event = NSApp.currentEvent
        let isRightClick = (event?.type == .rightMouseUp || event?.type == .rightMouseDown)
        let isOptionClick = event?.modifierFlags.contains(.option) == true
        if isRightClick || isOptionClick {
            triggerRestShortcut()
            return
        }
        togglePopover(sender)
    }

    private func setupPopover() {
        let pop = NSPopover()
        pop.behavior = .transient
        pop.animates = true
        pop.contentSize = NSSize(width: 340, height: 376)

        let vc = NSViewController()
        let vfx = WebViewHost.makeFrostedContainer(cornerRadius: 0, material: .popover)
        vfx.frame = NSRect(x: 0, y: 0, width: 340, height: 376)

        let host = WebViewHost(pageName: "popover", delegate: self)
        host.webView.frame = vfx.bounds
        host.webView.autoresizingMask = [.width, .height]
        vfx.addSubview(host.webView)
        vc.view = vfx

        pop.contentViewController = vc
        self.popover = pop
        self.popoverHost = host
    }

    @objc func togglePopover(_ sender: Any?) {
        guard let pop = popover, let engine = engineHost, statusItem?.button != nil else { return }
        if pop.isShown {
            pop.performClose(sender)
        } else {
            if isFullscreenOverlayProtected() {
                overlayController?.ensureProtectedOverlayVisible()
                return
            }
            let snap = engine.currentSnapshot()
            let updateJSON = updateManager.currentStateJSON()
            let showPopover: @MainActor (Double?) -> Void = { [weak self] h in
                guard let self, let btn = self.statusItem?.button, let p = self.popover, !p.isShown else { return }
                if let h, h >= 240, h <= 540 {
                    let targetSize = NSSize(width: 340, height: CGFloat(h))
                    p.contentSize = targetSize
                    p.contentViewController?.view.frame.size = targetSize
                }
                p.show(relativeTo: btn.bounds, of: btn, preferredEdge: .minY)
                p.contentViewController?.view.window?.makeKey()
            }
            if let host = popoverHost {
                host.syncPopoverBeforeShow(snapshotJSON: snap.json, updateJSON: updateJSON, completion: showPopover)
            } else {
                showPopover(nil)
            }
        }
    }

    // MARK: - Welcome & Preferences Windows

    private func showWelcomeWindow(snapshotJSON: String) {
        if let win = welcomeWindow {
            welcomeHost?.pushSnapshotJSON(snapshotJSON)
            win.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }

        let rect = NSRect(x: 0, y: 0, width: 600, height: 490)
        let win = NSWindow(
            contentRect: rect,
            styleMask: [.titled, .closable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        win.titleVisibility = .hidden
        win.titlebarAppearsTransparent = true
        win.isMovableByWindowBackground = true
        win.isOpaque = false
        win.backgroundColor = .clear
        win.center()

        let vfx = WebViewHost.makeFrostedContainer(cornerRadius: 14, material: .hudWindow)
        vfx.frame = rect
        vfx.autoresizingMask = [.width, .height]
        win.contentView = vfx

        let host = WebViewHost(pageName: "welcome", delegate: self)
        host.webView.frame = vfx.bounds
        host.webView.autoresizingMask = [.width, .height]
        vfx.addSubview(host.webView)
        host.pushSnapshotJSON(snapshotJSON)

        self.welcomeWindow = win
        self.welcomeHost = host

        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func showPreferencesWindow() {
        popover.performClose(nil)
        let snap = engineHost.currentSnapshot()
        let updateJSON = updateManager.currentStateJSON()

        if let win = prefsWindow {
            if !win.isVisible {
                win.alphaValue = 0.01
                win.makeKeyAndOrderFront(nil)
                NSApp.activate(ignoringOtherApps: true)
                prefsHost?.resetAndPushPreferencesJSON(snapshotJSON: snap.json, updateJSON: updateJSON) {
                    win.alphaValue = 1.0
                }
            } else {
                prefsHost?.resetAndPushPreferencesJSON(snapshotJSON: snap.json, updateJSON: updateJSON) {
                    win.makeKeyAndOrderFront(nil)
                    NSApp.activate(ignoringOtherApps: true)
                }
            }
            return
        }

        let rect = NSRect(x: 0, y: 0, width: 520, height: 664)
        let win = NSWindow(
            contentRect: rect,
            styleMask: [.titled, .closable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        win.title = "MoveNow 偏好设置"
        win.titleVisibility = .hidden
        win.titlebarAppearsTransparent = true
        win.isMovableByWindowBackground = true
        win.isOpaque = false
        win.backgroundColor = .clear
        win.isReleasedWhenClosed = false
        win.center()

        let vfx = WebViewHost.makeFrostedContainer(cornerRadius: 14, material: .hudWindow)
        vfx.frame = rect
        vfx.autoresizingMask = [.width, .height]
        win.contentView = vfx

        let host = WebViewHost(pageName: "preferences", delegate: self)
        host.webView.frame = vfx.bounds
        host.webView.autoresizingMask = [.width, .height]
        vfx.addSubview(host.webView)
        host.pushSnapshotJSON(snap.json)
        host.pushUpdateStateJSON(updateManager.currentStateJSON())

        self.prefsWindow = win
        self.prefsHost = host

        NotificationCenter.default.addObserver(
            forName: NSWindow.willCloseNotification,
            object: win,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.prefsHost?.resetPreferencesView()
            }
        }

        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func currentInsightsJSON(snapshot: [String: Any]) -> String {
        let sensor = lastSensorReading
        let lab = lastLabSample ?? optionalLabMonitor.sampleAndDrain(
            frontBundleId: sensor?.frontAppBundleId ?? "",
            frontAppName: sensor?.frontAppName ?? ""
        )
        return telemetryRecorder.exportInsightsJSON(snapshot: snapshot, sensor: sensor, lab: lab)
    }

    private func showInsightsWindow() {
        restorePrefsAfterPreview = false
        popover.performClose(nil)
        overlayController.hideWeeklyPostcard(immediate: true)
        let snap = engineHost.currentSnapshot()
        let insightsJSON = currentInsightsJSON(snapshot: snap.dict)
        lastInsightsPushUptime = ProcessInfo.processInfo.systemUptime

        if let win = insightsWindow {
            insightsHost?.pushSnapshotJSON(snap.json)
            if !win.isVisible {
                win.alphaValue = 0.01
                win.makeKeyAndOrderFront(nil)
                NSApp.activate(ignoringOtherApps: true)
                insightsHost?.resetAndPushInsightsJSON(insightsJSON) {
                    win.alphaValue = 1.0
                }
            } else {
                insightsHost?.resetAndPushInsightsJSON(insightsJSON) {
                    win.makeKeyAndOrderFront(nil)
                    NSApp.activate(ignoringOtherApps: true)
                }
            }
            return
        }

        let rect = NSRect(x: 0, y: 0, width: 620, height: 740)
        let win = NSWindow(
            contentRect: rect,
            styleMask: [.titled, .closable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        win.title = "MoveNow 健康节律洞察"
        win.titleVisibility = .hidden
        win.titlebarAppearsTransparent = true
        win.isMovableByWindowBackground = true
        win.isOpaque = false
        win.backgroundColor = .clear
        win.isReleasedWhenClosed = false
        win.center()

        let vfx = WebViewHost.makeFrostedContainer(cornerRadius: 14, material: .hudWindow)
        vfx.frame = rect
        vfx.autoresizingMask = [.width, .height]
        win.contentView = vfx

        let host = WebViewHost(pageName: "insights", delegate: self)
        host.webView.frame = vfx.bounds
        host.webView.autoresizingMask = [.width, .height]
        vfx.addSubview(host.webView)
        host.pushSnapshotJSON(snap.json)
        host.pushInsightsJSON(insightsJSON)

        self.insightsWindow = win
        self.insightsHost = host

        NotificationCenter.default.addObserver(
            forName: NSWindow.willCloseNotification,
            object: win,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.insightsHost?.resetInsightsView()
            }
        }

        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    // MARK: - Tick Loop & Engine Events

    private func startTickLoop() {
        tickTimer?.cancel()
        let timer = DispatchSource.makeTimerSource(flags: .strict, queue: .main)
        timer.schedule(
            deadline: .now() + .milliseconds(500),
            repeating: .milliseconds(500),
            leeway: .milliseconds(50)
        )
        timer.setEventHandler { [weak self] in
            MainActor.assumeIsolated {
                self?.performTick()
            }
        }
        timer.resume()
        tickTimer = timer
    }

    private func performTick() {
        let prevSnap = engineHost.currentSnapshot().dict
        let sensor = activityMonitor.sample()
        let lab = optionalLabMonitor.sampleAndDrain(frontBundleId: sensor.frontAppBundleId, frontAppName: sensor.frontAppName)
        lastSensorReading = sensor
        lastLabSample = lab
        let res = engineHost.tick(sensor: sensor)
        telemetryRecorder.recordTick(sensor: sensor, lab: lab, prevSnapshot: prevSnap, nextSnapshot: res.snapshot, events: res.events)
        logTransitionsIfNeeded(sensor: sensor, snapshot: res.snapshot)
        processEngineResult(res)

        if insightsWindow?.isVisible != true,
           let postcardJSON = telemetryRecorder.checkShouldTriggerWeeklyPostcard(sensor: sensor, snapshot: res.snapshot) {
            overlayController.showWeeklyPostcard(snapshotJSON: res.snapshotJSON, postcardJSON: postcardJSON)
            appendLog("weeklyPostcard=autoTriggered")
        }

        maybeAutoInstallStagedUpdate(sensor: sensor, snapshot: res.snapshot)
    }

    private func maybeAutoInstallStagedUpdate(sensor: SensorReading, snapshot: [String: Any]) {
        guard updateManager.isReadyForIdleAutoInstall else { return }
        let phase = snapshot["phase"] as? String ?? "working"
        guard phase == "working" || phase == "waiting_activity" else { return }
        if (snapshot["isPreview"] as? Bool) == true || (snapshot["quietSealPending"] as? Bool) == true {
            return
        }
        if popover?.isShown == true ||
            prefsWindow?.isVisible == true ||
            insightsWindow?.isVisible == true ||
            welcomeWindow?.isVisible == true ||
            overlayController.hasAnyVisibleWindow {
            return
        }
        let idleSec = min(sensor.secondsSinceLastKey, sensor.secondsSinceLastMouse)
        guard idleSec >= 45.0 else { return }
        appendLog("autoUpdate=idleApply v\(updateManager.availableVersion) idle=\(Int(idleSec))s")
        updateManager.applyStagedUpdateNow()
    }

    private func logTransitionsIfNeeded(sensor: SensorReading, snapshot: [String: Any]) {
        let phase = snapshot["phase"] as? String ?? "unknown"
        let avoiding = snapshot["avoiding"] as? Bool ?? false
        let reason = snapshot["avoidingReason"] as? String ?? "none"
        let avoidingApp = sensor.avoidingApp ?? ""
        let dnd = snapshot["dndActive"] as? Bool ?? false
        let elapsed = Int((snapshot["workElapsedSec"] as? Double) ?? 0)
        let coalescedJump = sensor.dtSec >= 10.0

        if phase != lastLoggedPhase ||
            avoiding != lastLoggedAvoiding ||
            avoidingApp != lastLoggedAvoidingApp ||
            sensor.isLockedOrAsleep != lastLoggedLocked ||
            dnd != lastLoggedDnd ||
            coalescedJump {
            lastLoggedPhase = phase
            lastLoggedAvoiding = avoiding
            lastLoggedAvoidingApp = avoidingApp
            lastLoggedLocked = sensor.isLockedOrAsleep
            lastLoggedDnd = dnd
            let appDetail = avoidingApp.isEmpty ? reason : "\(reason):\(avoidingApp)"
            let dtNote = coalescedJump ? String(format: " dt=%.1fs", sensor.dtSec) : ""
            appendLog("phase=\(phase) elapsed=\(elapsed)s dnd=\(dnd) avoiding=\(avoiding)(\(appDetail)) locked=\(sensor.isLockedOrAsleep) keyIdle=\(Int(sensor.secondsSinceLastKey))s mouseIdle=\(Int(sensor.secondsSinceLastMouse))s delta=\(Int(sensor.mouseDeltaPx.rounded()))px\(dtNote)")
        }
    }

    private func appendLog(_ message: String) {
        let logDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs")
        let logURL = logDir.appendingPathComponent("MoveNow.log")
        let formatter = ISO8601DateFormatter()
        let line = "[\(formatter.string(from: Date()))] \(message)\n"
        guard let data = line.data(using: .utf8) else { return }
        if let attrs = try? FileManager.default.attributesOfItem(atPath: logURL.path),
           let size = attrs[.size] as? UInt64, size > 65536 {
            try? data.write(to: logURL)
            return
        }
        if let handle = try? FileHandle(forWritingTo: logURL) {
            handle.seekToEndOfFile()
            handle.write(data)
            try? handle.close()
        } else {
            try? data.write(to: logURL)
        }
    }

    private func processEngineResult(_ result: EngineStepResult) {
        var shouldHandoverDisplay = false
        for event in result.events {
            switch event.type {
            case "hide_overlay":
                let restore = event.payload["restoreFocus"] as? Bool ?? true
                let fade = event.payload["peakEndFade"] as? Bool ?? true
                let wakeSeal = (event.payload["wakeSeal"] as? Bool) ?? (event.payload["thawFrost"] as? Bool) ?? false
                let cancelGentle = event.payload["cancelGentleSeal"] as? Bool ?? false
                let fastDismiss = event.payload["fastDismiss"] as? Bool ?? false
                overlayController.hideAll(
                    restoreFocus: restore,
                    peakEndFade: fade,
                    thawFrost: wakeSeal,
                    cancelGentleSeal: cancelGentle,
                    fastDismiss: fastDismiss
                )
            case "play_gentle_chime":
                playGentleChime()
            case "stage1_display_handover":
                shouldHandoverDisplay = true
            default:
                break
            }
        }

        let keepAwakeMode: String
        if let mode = result.snapshot["keepAwakeMode"] as? String {
            keepAwakeMode = mode
        } else {
            keepAwakeMode = (result.snapshot["keepAwakeActive"] as? Bool == true) ? "display" : "none"
        }
        syncSleepAssertion(mode: keepAwakeMode)
        if shouldHandoverDisplay {
            requestPoliteDisplaySleepIfUncontested()
        }

        let curPhase = result.snapshot["phase"] as? String ?? "working"
        let curMode = result.snapshot["presentationMode"] as? String ?? "fullscreen"
        syncFullscreenEscCapture(active: curPhase == "resting" && curMode == "fullscreen")

        overlayController.update(snapshot: result.snapshot, snapshotJSON: result.snapshotJSON)

        if restorePrefsAfterPreview {
            let phase = result.snapshot["phase"] as? String ?? "working"
            let isPrev = result.snapshot["isPreview"] as? Bool ?? false
            if phase != "resting" || !isPrev {
                restorePrefsAfterPreview = false
                if let win = prefsWindow, !isFullscreenOverlayProtected() {
                    prefsHost?.pushSnapshotJSON(result.snapshotJSON)
                    prefsHost?.pushUpdateStateJSON(updateManager.currentStateJSON())
                    win.alphaValue = 1.0
                    win.makeKeyAndOrderFront(nil)
                    if #available(macOS 14.0, *) {
                        NSApp.activate()
                    } else {
                        NSApp.activate(ignoringOtherApps: true)
                    }
                }
            }
        }

        if popover.isShown {
            popoverHost?.pushSnapshotJSON(result.snapshotJSON)
        }
        if prefsWindow?.isVisible == true {
            prefsHost?.pushSnapshotJSON(result.snapshotJSON)
        }
        if insightsWindow?.isVisible == true {
            let nowUp = ProcessInfo.processInfo.systemUptime
            if nowUp - lastInsightsPushUptime >= 8.0 {
                lastInsightsPushUptime = nowUp
                insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: result.snapshot))
            }
        }
        updateStatusIcon(snapshot: result.snapshot)
    }

    // MARK: - WebBridgeDelegate

    func handleWebMessage(type: String, payload: [String: Any], sourceView: WKWebView) {
        switch type {
        case "ready":
            let snap = engineHost.currentSnapshot()
            let json = snap.json
            if sourceView === popoverHost?.webView {
                popoverHost?.pushSnapshotJSON(json)
                popoverHost?.pushUpdateStateJSON(updateManager.currentStateJSON())
            } else if sourceView === prefsHost?.webView {
                prefsHost?.pushSnapshotJSON(json)
                prefsHost?.pushUpdateStateJSON(updateManager.currentStateJSON())
            } else if sourceView === insightsHost?.webView {
                insightsHost?.pushSnapshotJSON(json)
                insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: snap.dict))
            } else if sourceView === welcomeHost?.webView {
                welcomeHost?.pushSnapshotJSON(json)
            } else {
                overlayController.update(snapshot: snap.dict, snapshotJSON: json)
            }

        case "completeOnboarding":
            let prevSnap = engineHost.currentSnapshot().dict
            let res = engineHost.completeOnboarding(payload)
            telemetryRecorder.recordActionTransition(sensor: lastSensorReading, prevSnapshot: prevSnap, nextSnapshot: res.snapshot, events: res.events)
            welcomeWindow?.orderOut(nil)
            welcomeWindow = nil
            welcomeHost = nil
            processEngineResult(res)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
                self?.togglePopover(nil)
            }

        case "updateSettings":
            let res = runEngineAction { engineHost.updateSettings(payload) }
            if let autoCheck = payload["autoCheckUpdates"] as? Bool {
                updateManager.setAutoCheckEnabled(autoCheck)
            }
            if let autoInstall = payload["autoInstallUpdates"] as? Bool {
                updateManager.setAutoInstallEnabled(autoInstall)
            }
            if insightsWindow?.isVisible == true {
                insightsHost?.pushSnapshotJSON(res.snapshotJSON)
                insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: res.snapshot))
            }

        case "startBreakNow":
            restorePrefsAfterPreview = false
            popover.performClose(nil)
            runEngineAction { engineHost.startBreakNow(isPreview: false) }

        case "startPreview":
            let wasPrefsVisible = (prefsWindow?.isVisible == true)
            prefsWindow?.orderOut(nil)
            popover.performClose(nil)
            let prevSnap = engineHost.currentSnapshot().dict
            let res = engineHost.startBreakNow(isPreview: true)
            telemetryRecorder.recordActionTransition(sensor: lastSensorReading, prevSnapshot: prevSnap, nextSnapshot: res.snapshot, events: res.events)
            restorePrefsAfterPreview = wasPrefsVisible && ((res.snapshot["isPreview"] as? Bool) == true)
            processEngineResult(res)

        case "snooze":
            runEngineAction { engineHost.snooze() }

        case "toggleDnd":
            let force = payload["active"] as? Bool
            runEngineAction { engineHost.toggleDnd(force) }

        case "setDndDuration":
            let preset = payload["preset"] as? String ?? "60"
            runEngineAction { engineHost.setDndDuration(preset) }

        case "extendCycle":
            let mins = (payload["minutes"] as? NSNumber)?.intValue ?? 15
            runEngineAction { engineHost.extendCurrentCycle(minutes: mins) }

        case "resetCycle":
            runEngineAction { engineHost.resetCurrentCycle() }

        case "resizePopover":
            if let h = (payload["height"] as? NSNumber)?.doubleValue, h >= 240, h <= 540 {
                let targetSize = NSSize(width: 340, height: CGFloat(h))
                popover?.contentSize = targetSize
                popover?.contentViewController?.view.frame.size = targetSize
            }

        case "escPressed":
            handleEscAction()

        case "wakeFromReturn":
            guard activityMonitor.hasGenuineSealedWakeInput() else {
                appendLog("wakeFromReturn=ignored(synthetic)")
                return
            }
            runEngineAction { engineHost.wakeFromReturn() }

        case "hoverSnooze":
            let hovering = payload["hovering"] as? Bool ?? false
            engineHost.setHoveringSnooze(hovering)

        case "openPreferences":
            showPreferencesWindow()

        case "openInsights":
            showInsightsWindow()

        case "refreshInsights":
            let snap = engineHost.currentSnapshot()
            insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: snap.dict))

        case "setLabOption":
            let key = payload["key"] as? String ?? ""
            let enabled = payload["enabled"] as? Bool ?? false
            if key == "headPosture" {
                optionalLabMonitor.setHeadPostureEnabled(enabled)
            } else if key == "accessibility" {
                optionalLabMonitor.setAccessibilityEnabled(enabled, promptForTrust: enabled)
            }
            lastLabSample = optionalLabMonitor.sampleAndDrain(
                frontBundleId: lastSensorReading?.frontAppBundleId ?? "",
                frontAppName: lastSensorReading?.frontAppName ?? ""
            )
            let snap = engineHost.currentSnapshot()
            insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: snap.dict))
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
                guard let self, self.insightsWindow?.isVisible == true else { return }
                self.lastLabSample = self.optionalLabMonitor.sampleAndDrain(
                    frontBundleId: self.lastSensorReading?.frontAppBundleId ?? "",
                    frontAppName: self.lastSensorReading?.frontAppName ?? ""
                )
                let s2 = self.engineHost.currentSnapshot()
                self.insightsHost?.pushInsightsJSON(self.currentInsightsJSON(snapshot: s2.dict))
            }

        case "openAccessibilityPrompt":
            optionalLabMonitor.openAccessibilitySettingsPrompt()

        case "calibrateHeadPosture":
            optionalLabMonitor.calibrateHeadNeutralNow()
            lastLabSample = optionalLabMonitor.sampleAndDrain(
                frontBundleId: lastSensorReading?.frontAppBundleId ?? "",
                frontAppName: lastSensorReading?.frontAppName ?? ""
            )
            let snap = engineHost.currentSnapshot()
            insightsHost?.pushInsightsJSON(currentInsightsJSON(snapshot: snap.dict))

        case "previewWeeklyPostcard":
            let snap = engineHost.currentSnapshot()
            let cardJSON = telemetryRecorder.exportPostcardPreviewJSON(snapshot: snap.dict)
            overlayController.showWeeklyPostcard(snapshotJSON: snap.json, postcardJSON: cardJSON)

        case "dismissWeeklyPostcard":
            overlayController.hideWeeklyPostcard(immediate: true)

        case "checkForUpdates":
            updateManager.checkForUpdates(manual: true)

        case "installUpdate":
            updateManager.installAvailableUpdate()

        case "openReleasePage":
            if let url = URL(string: "https://github.com/xjzc-mt/move-now/releases/latest") {
                NSWorkspace.shared.open(url)
            }

        case "closePopover":
            popover.performClose(nil)

        case "quitApp":
            NSApp.terminate(nil)

        default:
            break
        }
    }

    @discardableResult
    private func runEngineAction(_ action: () -> EngineStepResult) -> EngineStepResult {
        let prevSnap = engineHost.currentSnapshot().dict
        let res = action()
        telemetryRecorder.recordActionTransition(
            sensor: lastSensorReading,
            prevSnapshot: prevSnap,
            nextSnapshot: res.snapshot,
            events: res.events
        )
        processEngineResult(res)
        return res
    }

    func handleEscFromOverlay() {
        handleEscAction()
    }

    private func handleEscAction() {
        let now = ProcessInfo.processInfo.systemUptime
        if (now - lastEscActionUptime) < 0.055 {
            return
        }
        lastEscActionUptime = now
        runEngineAction { engineHost.handleEscKey() }
    }

    private func syncFullscreenEscCapture(active: Bool) {
        if active {
            guard escHotKeyRef == nil else { return }
            let escID = EventHotKeyID(signature: OSType(0x4D4E4F57), id: 2) // 'MNOW' #2: fullscreen resting ESC
            var ref: EventHotKeyRef?
            let status = RegisterEventHotKey(
                UInt32(kVK_Escape),
                0,
                escID,
                GetApplicationEventTarget(),
                0,
                &ref
            )
            if status == noErr {
                escHotKeyRef = ref
            }
        } else if let ref = escHotKeyRef {
            UnregisterEventHotKey(ref)
            escHotKeyRef = nil
        }
    }

    func triggerRestShortcut() {
        restorePrefsAfterPreview = false
        popover.performClose(nil)
        runEngineAction { engineHost.startBreakNow(isPreview: false, fromShortcut: true) }
    }

    // MARK: - Global Hotkey (Option + Command + R)

    private func registerGlobalHotKey() {
        gHotKeyAppDelegate = self
        var eventType = EventTypeSpec(
            eventClass: OSType(kEventClassKeyboard),
            eventKind: UInt32(kEventHotKeyPressed)
        )
        InstallEventHandler(
            GetApplicationEventTarget(),
            moveNowHotKeyHandler,
            1,
            &eventType,
            nil,
            nil
        )
        let hotKeyID = EventHotKeyID(signature: OSType(0x4D4E4F57), id: 1) // 'MNOW'
        RegisterEventHotKey(
            UInt32(kVK_ANSI_R),
            UInt32(optionKey | cmdKey),
            hotKeyID,
            GetApplicationEventTarget(),
            0,
            &hotKeyRef
        )
    }

    // MARK: - Adaptive Two-Stage Sealed Keep-Awake (Default OFF; Power & Co-App Aware)

    private func syncSleepAssertion(mode: String) {
        let normalized = (mode == "display" || mode == "system") ? mode : "none"
        if normalized == sleepAssertionMode {
            return
        }
        releaseSleepAssertion()
        guard normalized != "none" else { return }

        let assertionType: CFString = (normalized == "display")
            ? (kIOPMAssertionTypePreventUserIdleDisplaySleep as CFString)
            : (kIOPMAssertionTypePreventUserIdleSystemSleep as CFString)
        let reason: CFString = (normalized == "display")
            ? ("MoveNow stage-1 sealed display & lock keep-awake" as CFString)
            : ("MoveNow stage-2 background agent & task keep-awake" as CFString)

        var id: IOPMAssertionID = 0
        let res = IOPMAssertionCreateWithName(
            assertionType,
            IOPMAssertionLevel(kIOPMAssertionLevelOn),
            reason,
            &id
        )
        if res == kIOReturnSuccess {
            sleepAssertionID = id
            sleepAssertionMode = normalized
            appendLog("sleepAssertion=acquired(\(normalized))")
        }
    }

    private func releaseSleepAssertion() {
        if let id = sleepAssertionID {
            let prevMode = sleepAssertionMode
            IOPMAssertionRelease(id)
            sleepAssertionID = nil
            sleepAssertionMode = "none"
            appendLog("sleepAssertion=released(\(prevMode))")
        }
    }

    private func requestPoliteDisplaySleepIfUncontested() {
        var statusUnmanaged: Unmanaged<CFDictionary>?
        if IOPMCopyAssertionsStatus(&statusUnmanaged) == kIOReturnSuccess,
           let dict = statusUnmanaged?.takeRetainedValue() as? [String: Any] {
            let activeDisplayAssertions = (dict[kIOPMAssertionTypePreventUserIdleDisplaySleep as String] as? NSNumber)?.intValue ?? 0
            if activeDisplayAssertions > 0 {
                appendLog("stage1Handover=deferred(otherDisplayAssertions=\(activeDisplayAssertions))")
                return
            }
        }
        let wrangler = IORegistryEntryFromPath(kIOMainPortDefault, "IOService:/IOResources/IODisplayWrangler")
        guard wrangler != MACH_PORT_NULL else { return }
        defer { IOObjectRelease(wrangler) }
        IORegistryEntrySetCFProperty(wrangler, "IORequestIdle" as CFString, kCFBooleanTrue)
        appendLog("stage1Handover=politeDisplaySleep")
    }

    // MARK: - Quiet Chime & Template Status Icon

    private func playGentleChime() {
        if let sound = NSSound(named: NSSound.Name("Glass")) ?? NSSound(named: NSSound.Name("Tink")) {
            sound.volume = 0.22
            sound.play()
        }
    }

    private func updateStatusIcon(snapshot: [String: Any]) {
        let dnd = snapshot["dndActive"] as? Bool ?? false
        let avoiding = snapshot["avoiding"] as? Bool ?? false
        let reason = snapshot["avoidingReason"] as? String ?? ""
        let hasUpdate = updateManager?.hasUpdateAvailable ?? false
        let updateVer = hasUpdate ? (updateManager?.availableVersion ?? "") : ""
        if dnd == lastDndState &&
            avoiding == lastAvoidingState &&
            reason == lastAvoidingReason &&
            hasUpdate == lastHasUpdateBadge &&
            updateVer == lastUpdateBadgeVer {
            return
        }
        lastDndState = dnd
        lastAvoidingState = avoiding
        lastAvoidingReason = reason
        lastHasUpdateBadge = hasUpdate
        lastUpdateBadgeVer = updateVer
        statusItem.button?.image = drawStatusIcon(dnd: dnd, avoiding: avoiding, hasUpdate: hasUpdate)

        let baseTip: String
        if dnd {
            baseTip = "MoveNow · 免打扰中"
        } else if avoiding {
            if reason == "meeting" {
                baseTip = "MoveNow · 通话/会议避让中"
            } else if reason == "mirroring" {
                baseTip = "MoveNow · 镜像投屏避让中"
            } else {
                baseTip = "MoveNow · 全屏演示避让中"
            }
        } else {
            baseTip = "MoveNow · 右键立即放松"
        }
        if hasUpdate && !updateVer.isEmpty {
            statusItem.button?.toolTip = "\(baseTip) · 新版本 v\(updateVer) 可更新"
        } else {
            statusItem.button?.toolTip = baseTip
        }
    }

    private func drawStatusIcon(dnd: Bool, avoiding: Bool, hasUpdate: Bool = false) -> NSImage {
        let size = NSSize(width: 18, height: 18)
        let image = NSImage(size: size, flipped: false) { _ in
            let muted = dnd || avoiding
            let fgBase: NSColor
            if hasUpdate {
                let match = NSAppearance.currentDrawing().bestMatch(from: [.darkAqua, .vibrantDark, .aqua, .vibrantLight])
                let isDark = (match == .darkAqua || match == .vibrantDark)
                fgBase = isDark ? .white : .black
            } else {
                fgBase = .black
            }
            let color = fgBase.withAlphaComponent(muted ? 0.48 : 0.94)
            color.setStroke()
            color.setFill()

            // Head
            NSBezierPath(ovalIn: NSRect(x: 7.1, y: 11.8, width: 3.8, height: 3.8)).fill()

            // Arms: overhead morning stretch when active; gently lowered at rest when in DND / avoiding
            let arms = NSBezierPath()
            if muted {
                arms.move(to: NSPoint(x: 4.6, y: 6.8))
                arms.curve(
                    to: NSPoint(x: 9.0, y: 10.2),
                    controlPoint1: NSPoint(x: 5.8, y: 9.4),
                    controlPoint2: NSPoint(x: 7.4, y: 10.2)
                )
                arms.curve(
                    to: NSPoint(x: 13.4, y: 6.8),
                    controlPoint1: NSPoint(x: 10.6, y: 10.2),
                    controlPoint2: NSPoint(x: 12.2, y: 9.4)
                )
            } else {
                arms.move(to: NSPoint(x: 3.3, y: 13.2))
                arms.curve(
                    to: NSPoint(x: 9.0, y: 9.8),
                    controlPoint1: NSPoint(x: 4.5, y: 10.4),
                    controlPoint2: NSPoint(x: 6.8, y: 9.8)
                )
                arms.curve(
                    to: NSPoint(x: 14.7, y: 13.2),
                    controlPoint1: NSPoint(x: 11.2, y: 9.8),
                    controlPoint2: NSPoint(x: 13.5, y: 10.4)
                )
            }
            arms.lineWidth = 1.65
            arms.lineCapStyle = .round
            arms.stroke()

            // Torso
            let torso = NSBezierPath()
            torso.move(to: NSPoint(x: 9.0, y: muted ? 10.2 : 9.8))
            torso.line(to: NSPoint(x: 9.0, y: 3.2))
            torso.lineWidth = 1.75
            torso.lineCapStyle = .round
            torso.stroke()

            // Clear visual indicator so DND / avoidance never looks like a silently broken timer
            if dnd {
                fgBase.withAlphaComponent(0.88).setStroke()
                let slash = NSBezierPath()
                slash.move(to: NSPoint(x: 3.4, y: 3.4))
                slash.line(to: NSPoint(x: 14.6, y: 14.6))
                slash.lineWidth = 1.5
                slash.lineCapStyle = .round
                slash.stroke()
            } else if avoiding && !hasUpdate {
                fgBase.withAlphaComponent(0.85).setFill()
                NSBezierPath(ovalIn: NSRect(x: 13.4, y: 13.0, width: 3.0, height: 3.0)).fill()
            }

            if hasUpdate {
                NSColor(srgbRed: 0.95, green: 0.47, blue: 0.32, alpha: 1.0).setFill()
                NSBezierPath(ovalIn: NSRect(x: 12.6, y: 12.6, width: 4.4, height: 4.4)).fill()
            }

            return true
        }
        image.isTemplate = !hasUpdate
        return image
    }
}
