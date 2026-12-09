import Cocoa
import CoreGraphics
import CoreAudio
import CoreMediaIO
import IOKit
import IOKit.ps
import IOKit.pwr_mgt
import notify

struct SensorReading {
    let dtSec: Double
    let secondsSinceLastKey: Double
    let secondsSinceLastMouse: Double
    let secondsSinceLastModifier: Double
    let secondsSinceLastClick: Double
    let secondsSinceLastDrag: Double
    let secondsSinceLastScroll: Double
    let mouseDeltaPx: Double
    let isMirroring: Bool
    let isFullscreenPresentation: Bool
    let isMeetingActive: Bool
    let isMicActive: Bool
    let isCameraActive: Bool
    let isSpeakerActive: Bool
    let isBluetoothAudioActive: Bool
    let avoidingApp: String?
    let frontAppBundleId: String
    let frontAppName: String
    let displayTopology: String
    let cursorScreenId: String
    let cursorScreenName: String
    let cursorScreenBuiltin: Bool
    let cursorScreenPrimary: Bool
    let cursorScreenPortrait: Bool
    let cursorScreenRole: String
    let cursorScreenRelRect: (x: Double, y: Double, w: Double, h: Double)
    let hasExternalKeyboard: Bool
    let isPureLaptopPosture: Bool
    let builtinBrightness: Double?
    let isLockedOrAsleep: Bool
    let onBattery: Bool
    let batteryPercent: Int
    let lowPowerMode: Bool
    let dayKey: String

    func toDictionary() -> [String: Any] {
        return [
            "dtSec": dtSec,
            "secondsSinceLastKey": secondsSinceLastKey,
            "secondsSinceLastMouse": secondsSinceLastMouse,
            "secondsSinceLastClick": secondsSinceLastClick,
            "secondsSinceLastScroll": secondsSinceLastScroll,
            "mouseDeltaPx": mouseDeltaPx,
            "isMirroring": isMirroring,
            "isFullscreenPresentation": isFullscreenPresentation,
            "isMeetingActive": isMeetingActive,
            "isLockedOrAsleep": isLockedOrAsleep,
            "onBattery": onBattery,
            "batteryPercent": batteryPercent,
            "lowPowerMode": lowPowerMode,
            "dayKey": dayKey
        ]
    }
}

@MainActor
final class ActivityMonitor {
    private var lastMousePoint: NSPoint = NSEvent.mouseLocation
    private var lastTickUptime: TimeInterval = ProcessInfo.processInfo.systemUptime
    private var lastHardwarePollUptime: TimeInterval = 0
    private var lastEnvPollUptime: TimeInterval = 0
    private var lastEnvFrontBundle: String = ""
    private var cachedMirroring: Bool = false
    private var cachedPresentationApp: String? = nil
    private var cachedPower: (onBattery: Bool, batteryPercent: Int, lowPowerMode: Bool) = (false, 100, false)
    private var cachedMicActive: Bool = false
    private var cachedCamActive: Bool = false
    private var cachedSpkActive: Bool = false
    private var cachedBtAudioActive: Bool = false
    private var cachedClamshellClosed: Bool = false
    private var cachedHasExternalKeyboard: Bool = false
    private var cachedBuiltinBrightness: Double? = nil
    private var displayServicesHandle: UnsafeMutableRawPointer?
    private var displayServicesLoaded: Bool = false
    private var isScreenLocked: Bool = false
    private var screenLockedMarkedAt: TimeInterval = 0
    private var isSystemAsleep: Bool = false
    private var sleepMarkedAt: TimeInterval = 0
    private var displayChangeQuietUntilUptime: TimeInterval = 0
    private var ucNotifyToken: Int32 = -1
    private var lastUcAssertionID: Int = 0
    private var lastUcNewTouchUptime: TimeInterval = -9999
    private let dayFormatter: DateFormatter

    private let presentationBundleIDs: Set<String> = [
        "com.apple.iWork.Keynote",
        "com.microsoft.Powerpoint",
        "com.kingsoft.wpsoffice.mac",
        "com.apple.Preview",
        "us.zoom.xos",
        "com.tencent.meeting",
        "com.larksuite.Lark",
        "com.electron.lark",
        "com.apple.QuickTimePlayerX",
        "com.colliderli.iina",
        "org.videolan.vlc"
    ]

    init() {
        let fmt = DateFormatter()
        fmt.calendar = Calendar(identifier: .gregorian)
        fmt.dateFormat = "yyyy-MM-dd"
        self.dayFormatter = fmt
        let ucName = "user.uid.\(getuid()).com.apple.universalcontrol.inputstate"
        var tok: Int32 = -1
        if notify_register_check(ucName, &tok) == NOTIFY_STATUS_OK {
            self.ucNotifyToken = tok
        }
        setupObservers()
    }

    deinit {
        if ucNotifyToken != -1 {
            notify_cancel(ucNotifyToken)
        }
    }

    private func setupObservers() {
        let dnc = DistributedNotificationCenter.default()
        dnc.addObserver(
            forName: NSNotification.Name("com.apple.screenIsLocked"),
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.isScreenLocked = true
                self?.screenLockedMarkedAt = ProcessInfo.processInfo.systemUptime
            }
        }
        dnc.addObserver(
            forName: NSNotification.Name("com.apple.screenIsUnlocked"),
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.isScreenLocked = false
                self?.lastTickUptime = ProcessInfo.processInfo.systemUptime
            }
        }

        let wsnc = NSWorkspace.shared.notificationCenter
        wsnc.addObserver(
            forName: NSWorkspace.willSleepNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.isSystemAsleep = true
                self?.sleepMarkedAt = ProcessInfo.processInfo.systemUptime
            }
        }
        wsnc.addObserver(
            forName: NSWorkspace.didWakeNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.isSystemAsleep = false
                self?.lastTickUptime = ProcessInfo.processInfo.systemUptime
            }
        }

        NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                guard let self else { return }
                self.displayChangeQuietUntilUptime = ProcessInfo.processInfo.systemUptime + 1.5
                self.lastMousePoint = NSEvent.mouseLocation
            }
        }
    }

    func sample() -> SensorReading {
        // Monotonic uptime pauses during genuine system sleep and is immune to NTP wall-clock jumps
        let now = ProcessInfo.processInfo.systemUptime
        let dt = max(0.05, min(300.0, now - lastTickUptime))
        lastTickUptime = now

        let keyDownIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .keyDown)
        let modIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .flagsChanged)
        let mouseMoveIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .mouseMoved)
        let leftClickIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .leftMouseDown)
        let rightClickIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .rightMouseDown)
        let otherClickIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .otherMouseDown)
        let leftDragIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .leftMouseDragged)
        let rightDragIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .rightMouseDragged)
        let otherDragIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .otherMouseDragged)
        let scrollIdle = CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .scrollWheel)
        let clickIdle = min(leftClickIdle, min(rightClickIdle, otherClickIdle))
        let dragIdle = min(leftDragIdle, min(rightDragIdle, otherDragIdle))
        let activeModDown = !NSEvent.modifierFlags.intersection([.shift, .control, .option, .command]).isEmpty
        let effectiveKeyIdle = activeModDown ? min(keyDownIdle, modIdle) : keyDownIdle
        var mouseIdle = min(mouseMoveIdle, min(clickIdle, min(dragIdle, scrollIdle)))

        let currentMouse = NSEvent.mouseLocation
        let inDisplayQuietWindow = now < displayChangeQuietUntilUptime
        let dx = currentMouse.x - lastMousePoint.x
        let dy = currentMouse.y - lastMousePoint.y
        let rawMouseDelta = hypot(dx, dy)
        lastMousePoint = currentMouse
        let physicalPointerIdle = min(mouseMoveIdle, dragIdle)
        var mouseDelta = (inDisplayQuietWindow || physicalPointerIdle > max(dt + 1.5, 2.5)) ? 0.0 : rawMouseDelta

        // Universal Control (通用控制): when macOS redirects local trackpad/keyboard HID stream to an adjacent iPad/Mac,
        // local CGEvent/NSEvent stays silent until the cursor crosses back over the screen border. Detect brand-new local
        // physical touch via UniversalControl's userActivity assertion so sealed mode wakes on the very first swipe.
        let ucMask = currentUniversalControlFilterMask()
        if (ucMask & 0x3) != 0 {
            let aid = queryUniversalControlActiveAssertionID()
            if aid != 0 {
                if aid != lastUcAssertionID {
                    lastUcAssertionID = aid
                    lastUcNewTouchUptime = now
                }
                if (now - lastUcNewTouchUptime) < 1.8 {
                    mouseIdle = min(mouseIdle, 0.1)
                    mouseDelta = max(mouseDelta, 12.0)
                } else {
                    mouseIdle = min(mouseIdle, 15.0)
                }
            } else {
                lastUcAssertionID = 0
            }
        } else {
            lastUcAssertionID = 0
        }

        // Ground-truth live screen lock check:
        // If session is unlocked and past the 2s notification race window, clear isScreenLocked immediately
        // even if screenIsUnlocked notification was missed and user hasn't moved mouse yet.
        let sessionLocked = isSessionScreenLocked()
        if sessionLocked {
            isScreenLocked = true
            screenLockedMarkedAt = now
        } else if isScreenLocked && (min(effectiveKeyIdle, mouseIdle) < 5.0 || (now - screenLockedMarkedAt) > 2.0) {
            isScreenLocked = false
        }

        // Self-heal isSystemAsleep if didWakeNotification was missed or sleep was aborted
        if isSystemAsleep && (min(effectiveKeyIdle, mouseIdle) < 3.0 || ((now - sleepMarkedAt) > 10.0 && dt < 5.0)) {
            isSystemAsleep = false
        }

        let front = NSWorkspace.shared.frontmostApplication
        let frontBundle = front?.bundleIdentifier ?? ""
        let frontName = front?.localizedName ?? frontBundle

        if now - lastEnvPollUptime >= 1.5 || lastEnvPollUptime == 0 || frontBundle != lastEnvFrontBundle {
            lastEnvPollUptime = now
            lastEnvFrontBundle = frontBundle
            cachedMirroring = detectScreenMirroring()
            cachedPresentationApp = detectFullscreenPresentation()
            cachedPower = samplePowerState()
        }
        let mirroring = cachedMirroring
        let presentationApp = cachedPresentationApp
        let power = cachedPower
        if now - lastHardwarePollUptime >= 2.0 || lastHardwarePollUptime == 0 {
            lastHardwarePollUptime = now
            refreshHardwareSignals()
        }
        let meetingActive = cachedMicActive || cachedCamActive
        let screenGeo = sampleCursorScreenGeometry(mouseLoc: currentMouse)
        let pureLaptop = (NSScreen.screens.count == 1) && !cachedClamshellClosed && screenGeo.builtin && !cachedHasExternalKeyboard
        let avoidLabel: String? = mirroring
            ? "mirroring"
            : (presentationApp ?? (meetingActive ? "meeting:\(frontName)" : nil))

        return SensorReading(
            dtSec: dt,
            secondsSinceLastKey: effectiveKeyIdle,
            secondsSinceLastMouse: mouseIdle,
            secondsSinceLastModifier: modIdle,
            secondsSinceLastClick: clickIdle,
            secondsSinceLastDrag: dragIdle,
            secondsSinceLastScroll: scrollIdle,
            mouseDeltaPx: mouseDelta,
            isMirroring: mirroring,
            isFullscreenPresentation: presentationApp != nil,
            isMeetingActive: meetingActive,
            isMicActive: cachedMicActive,
            isCameraActive: cachedCamActive,
            isSpeakerActive: cachedSpkActive,
            isBluetoothAudioActive: cachedBtAudioActive,
            avoidingApp: avoidLabel,
            frontAppBundleId: frontBundle,
            frontAppName: frontName,
            displayTopology: screenGeo.topology,
            cursorScreenId: screenGeo.id,
            cursorScreenName: screenGeo.name,
            cursorScreenBuiltin: screenGeo.builtin,
            cursorScreenPrimary: screenGeo.primary,
            cursorScreenPortrait: screenGeo.portrait,
            cursorScreenRole: screenGeo.role,
            cursorScreenRelRect: screenGeo.relRect,
            hasExternalKeyboard: cachedHasExternalKeyboard,
            isPureLaptopPosture: pureLaptop,
            builtinBrightness: cachedBuiltinBrightness,
            isLockedOrAsleep: sessionLocked || isScreenLocked || isSystemAsleep,
            onBattery: power.onBattery,
            batteryPercent: power.batteryPercent,
            lowPowerMode: power.lowPowerMode,
            dayKey: dayFormatter.string(from: Date())
        )
    }

    func hasGenuineSealedWakeInput(allowPointerMove: Bool = true) -> Bool {
        let now = ProcessInfo.processInfo.systemUptime
        if (now - lastUcNewTouchUptime) < 2.0 {
            return true
        }
        let directTypes: [CGEventType] = [
            .keyDown,
            .leftMouseDown, .rightMouseDown, .otherMouseDown,
            .scrollWheel
        ]
        for eventType in directTypes {
            if CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: eventType) < 1.8 {
                return true
            }
        }
        if !NSEvent.modifierFlags.intersection([.shift, .control, .option, .command]).isEmpty,
           CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .flagsChanged) < 1.8 {
            return true
        }
        guard allowPointerMove, now >= displayChangeQuietUntilUptime else {
            return false
        }
        let moveTypes: [CGEventType] = [
            .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged
        ]
        for eventType in moveTypes {
            if CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: eventType) < 1.8 {
                return true
            }
        }
        return false
    }

    private func currentUniversalControlFilterMask() -> UInt64 {
        guard ucNotifyToken != -1 else { return 0 }
        var state: UInt64 = 0
        if notify_get_state(ucNotifyToken, &state) == NOTIFY_STATUS_OK {
            return state
        }
        return 0
    }

    private func queryUniversalControlActiveAssertionID() -> Int {
        var assertionsByPid: Unmanaged<CFDictionary>?
        guard IOPMCopyAssertionsByProcess(&assertionsByPid) == kIOReturnSuccess,
              let dict = assertionsByPid?.takeRetainedValue() as? [NSNumber: [[String: Any]]] else {
            return 0
        }
        for (_, list) in dict {
            for item in list {
                if let name = item[kIOPMAssertionNameKey as String] as? String,
                   name == "com.apple.universalcontrol.userActivity" {
                    if let aid = (item["AssertionID"] as? NSNumber)?.intValue, aid != 0 {
                        return aid
                    }
                    return 1
                }
            }
        }
        return 0
    }

    private func refreshHardwareSignals() {
        let mic = queryDefaultAudioState(isInput: true)
        let spk = queryDefaultAudioState(isInput: false)
        cachedMicActive = mic.running
        cachedSpkActive = spk.running
        cachedBtAudioActive = spk.running && spk.bluetooth
        cachedCamActive = queryAnyCameraRunning()

        let pm = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("IOPMrootDomain"))
        if pm != MACH_PORT_NULL {
            cachedClamshellClosed = (IORegistryEntryCreateCFProperty(pm, "AppleClamshellState" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? Bool) ?? false
            IOObjectRelease(pm)
        }

        cachedHasExternalKeyboard = detectExternalKeyboardViaRegistry()
        cachedBuiltinBrightness = queryBuiltinDisplayBrightness()
    }

    /// Zero-permission IORegistry property inspection (never opens IOHIDDevice -> zero Input Monitoring TCC popup).
    private func detectExternalKeyboardViaRegistry() -> Bool {
        var iter: io_iterator_t = 0
        guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching("IOHIDDevice"), &iter) == KERN_SUCCESS else {
            return false
        }
        defer { IOObjectRelease(iter) }

        var entry = IOIteratorNext(iter)
        while entry != MACH_PORT_NULL {
            defer {
                IOObjectRelease(entry)
                entry = IOIteratorNext(iter)
            }
            let page = (IORegistryEntryCreateCFProperty(entry, "PrimaryUsagePage" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? NSNumber)?.intValue ?? 0
            let usage = (IORegistryEntryCreateCFProperty(entry, "PrimaryUsage" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? NSNumber)?.intValue ?? 0
            guard page == 1 && usage == 6 else { continue } // GenericDesktop :: Keyboard

            let builtIn = (IORegistryEntryCreateCFProperty(entry, "Built-In" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? NSNumber)?.boolValue ?? false
            if builtIn { continue }

            let transport = (IORegistryEntryCreateCFProperty(entry, "Transport" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? String ?? "").lowercased()
            let product = (IORegistryEntryCreateCFProperty(entry, "Product" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? String ?? "").lowercased()
            if product.contains("internal") || product.contains("virtual") || product.contains("karabiner") || product.contains("headset") || product.contains("airpods") {
                continue
            }
            if transport.contains("usb") || transport.contains("bluetooth") {
                return true
            }
        }
        return false
    }

    private func queryBuiltinDisplayBrightness() -> Double? {
        typealias GetBrightnessFn = @convention(c) (CGDirectDisplayID, UnsafeMutablePointer<Float>) -> Int32
        if !displayServicesLoaded {
            displayServicesLoaded = true
            displayServicesHandle = dlopen("/System/Library/PrivateFrameworks/DisplayServices.framework/DisplayServices", RTLD_LAZY)
        }
        guard let handle = displayServicesHandle,
              let sym = dlsym(handle, "DisplayServicesGetBrightness") else {
            return nil
        }
        let fn = unsafeBitCast(sym, to: GetBrightnessFn.self)
        for scr in NSScreen.screens {
            guard let n = scr.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else { continue }
            let did = CGDirectDisplayID(n.uint32Value)
            if CGDisplayIsBuiltin(did) != 0 {
                var val: Float = -1
                if fn(did, &val) == 0 && val >= 0 && val <= 1.0 {
                    return Double((val * 100).rounded() / 100)
                }
            }
        }
        return nil
    }

    private func queryDefaultAudioState(isInput: Bool) -> (running: Bool, bluetooth: Bool) {
        var devAddr = AudioObjectPropertyAddress(
            mSelector: isInput ? kAudioHardwarePropertyDefaultInputDevice : kAudioHardwarePropertyDefaultOutputDevice,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var devID = AudioDeviceID(0)
        var sz = UInt32(MemoryLayout<AudioDeviceID>.size)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &devAddr, 0, nil, &sz, &devID) == noErr,
              devID != 0 else {
            return (false, false)
        }
        var runAddr = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyDeviceIsRunningSomewhere,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var running: UInt32 = 0
        var rSz = UInt32(MemoryLayout<UInt32>.size)
        _ = AudioObjectGetPropertyData(devID, &runAddr, 0, nil, &rSz, &running)

        var trAddr = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyTransportType,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var transport: UInt32 = 0
        var tSz = UInt32(MemoryLayout<UInt32>.size)
        _ = AudioObjectGetPropertyData(devID, &trAddr, 0, nil, &tSz, &transport)
        return (running != 0, transport == kAudioDeviceTransportTypeBluetooth)
    }

    private func queryAnyCameraRunning() -> Bool {
        var prop = CMIOObjectPropertyAddress(
            mSelector: CMIOObjectPropertySelector(kCMIOHardwarePropertyDevices),
            mScope: CMIOObjectPropertyScope(kCMIOObjectPropertyScopeGlobal),
            mElement: CMIOObjectPropertyElement(kCMIOObjectPropertyElementMain)
        )
        var dataSize: UInt32 = 0
        guard CMIOObjectGetPropertyDataSize(CMIOObjectID(kCMIOObjectSystemObject), &prop, 0, nil, &dataSize) == noErr,
              dataSize > 0 else {
            return false
        }
        let count = Int(dataSize) / MemoryLayout<CMIODeviceID>.size
        var devs = [CMIODeviceID](repeating: 0, count: count)
        var used: UInt32 = 0
        guard CMIOObjectGetPropertyData(CMIOObjectID(kCMIOObjectSystemObject), &prop, 0, nil, dataSize, &used, &devs) == noErr else {
            return false
        }
        for d in devs {
            var runProp = CMIOObjectPropertyAddress(
                mSelector: CMIOObjectPropertySelector(kCMIODevicePropertyDeviceIsRunningSomewhere),
                mScope: CMIOObjectPropertyScope(kCMIOObjectPropertyScopeGlobal),
                mElement: CMIOObjectPropertyElement(kCMIOObjectPropertyElementMain)
            )
            var on: UInt32 = 0
            var u: UInt32 = 0
            if CMIOObjectGetPropertyData(d, &runProp, 0, nil, UInt32(MemoryLayout<UInt32>.size), &u, &on) == noErr && on != 0 {
                return true
            }
        }
        return false
    }

    private func classifyScreenRole(screen: NSScreen, main: NSScreen, totalScreens: Int) -> String {
        if totalScreens == 1 {
            return cachedClamshellClosed ? "clamshell_external" : "primary"
        }
        if screen === main {
            return "primary"
        }
        let sf = screen.frame
        let mf = main.frame
        let overlapX = min(sf.maxX, mf.maxX) - max(sf.minX, mf.minX)
        let overlapY = min(sf.maxY, mf.maxY) - max(sf.minY, mf.minY)
        let minW = max(1.0, min(sf.width, mf.width))
        let minH = max(1.0, min(sf.height, mf.height))

        let isAbove = sf.midY > mf.maxY - 40
        let isBelow = sf.midY < mf.minY + 40
        let isLeft = sf.midX < mf.minX + 40
        let isRight = sf.midX > mf.maxX - 40

        if isAbove {
            if overlapX >= minW * 0.30 { return "above" }
            return sf.midX < mf.midX ? "top_left" : "top_right"
        }
        if isBelow {
            if overlapX >= minW * 0.30 { return "below" }
            return sf.midX < mf.midX ? "bottom_left" : "bottom_right"
        }
        if isLeft {
            if overlapY >= minH * 0.30 { return "left" }
            return sf.midY > mf.midY ? "top_left" : "bottom_left"
        }
        if isRight {
            if overlapY >= minH * 0.30 { return "right" }
            return sf.midY > mf.midY ? "top_right" : "bottom_right"
        }
        let dx = sf.midX - mf.midX
        let dy = sf.midY - mf.midY
        if abs(dx) >= abs(dy) {
            return dx < 0 ? "left" : "right"
        } else {
            return dy > 0 ? "above" : "below"
        }
    }

    private func sampleCursorScreenGeometry(mouseLoc: NSPoint) -> (
        topology: String,
        id: String,
        name: String,
        builtin: Bool,
        primary: Bool,
        portrait: Bool,
        role: String,
        relRect: (x: Double, y: Double, w: Double, h: Double)
    ) {
        let screens = NSScreen.screens
        guard !screens.isEmpty else {
            return ("single", "", "", false, true, false, "primary", (0, 0, 1, 1))
        }
        let mainID = CGMainDisplayID()
        let mainScr = screens.first { scr in
            guard let n = scr.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else { return false }
            return CGDirectDisplayID(n.uint32Value) == mainID
        } ?? screens[0]

        let topology: String
        if screens.count == 1 {
            topology = cachedClamshellClosed ? "clamshell" : "single"
        } else {
            let otherRoles = screens.filter { $0 !== mainScr }.map {
                classifyScreenRole(screen: $0, main: mainScr, totalScreens: screens.count)
            }
            let hasVertical = otherRoles.contains { $0 == "above" || $0 == "below" || $0.hasPrefix("top_") || $0.hasPrefix("bottom_") }
            let hasHorizontal = otherRoles.contains { $0 == "left" || $0 == "right" || $0.hasSuffix("_left") || $0.hasSuffix("_right") }
            if hasVertical && hasHorizontal {
                topology = "hybrid_multi"
            } else if hasVertical {
                topology = "vertical_stack"
            } else {
                topology = "horizontal_side"
            }
        }

        let activeScr = screens.first { NSMouseInRect(mouseLoc, $0.frame, false) } ?? mainScr
        let dispID = (activeScr.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0
        let builtin = dispID != 0 && CGDisplayIsBuiltin(dispID) != 0
        let isPri = (activeScr === mainScr)
        let sf = activeScr.frame
        let mf = mainScr.frame
        let portrait = sf.height > sf.width * 1.05
        let role = classifyScreenRole(screen: activeScr, main: mainScr, totalScreens: screens.count)

        let mw = max(1.0, Double(mf.width))
        let mh = max(1.0, Double(mf.height))
        let relX = ((Double(sf.minX - mf.minX) / mw) * 100).rounded() / 100
        // Convert Cocoa bottom-up Y to CSS top-down Y relative to primary screen top-left
        let relY = ((Double(mf.maxY - sf.maxY) / mh) * 100).rounded() / 100
        let relW = ((Double(sf.width) / mw) * 100).rounded() / 100
        let relH = ((Double(sf.height) / mh) * 100).rounded() / 100

        return (topology, String(dispID), activeScr.localizedName, builtin, isPri, portrait, role, (relX, relY, relW, relH))
    }

    private func samplePowerState() -> (onBattery: Bool, batteryPercent: Int, lowPowerMode: Bool) {
        let lowPower = ProcessInfo.processInfo.isLowPowerModeEnabled
        guard let blob = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let list = IOPSCopyPowerSourcesList(blob)?.takeRetainedValue() as? [CFTypeRef],
              !list.isEmpty else {
            return (false, 100, lowPower)
        }
        var onBattery = false
        var pct = 100
        for ps in list {
            guard let desc = IOPSGetPowerSourceDescription(blob, ps)?.takeUnretainedValue() as? [String: Any] else {
                continue
            }
            if let state = desc[kIOPSPowerSourceStateKey as String] as? String,
               state == (kIOPSBatteryPowerValue as String) {
                onBattery = true
            }
            if let cur = desc[kIOPSCurrentCapacityKey as String] as? Int,
               let maxCap = desc[kIOPSMaxCapacityKey as String] as? Int,
               maxCap > 0 {
                pct = max(0, min(100, Int(round(Double(cur) * 100.0 / Double(maxCap)))))
            }
        }
        return (onBattery, pct, lowPower)
    }

    private func isSessionScreenLocked() -> Bool {
        guard let dict = CGSessionCopyCurrentDictionary() as? [String: Any] else {
            return false
        }
        if let locked = dict["CGSSessionScreenIsLocked"] as? Bool, locked {
            return true
        }
        if let onConsole = dict["kCGSSessionOnConsoleKey"] as? Bool, !onConsole {
            return true
        }
        return false
    }

    private func detectScreenMirroring() -> Bool {
        for screen in NSScreen.screens {
            if let num = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber {
                let displayID = CGDirectDisplayID(num.uint32Value)
                if CGDisplayIsInMirrorSet(displayID) != 0 {
                    return true
                }
            }
        }
        return false
    }

    private let ignoredSystemBundleIDs: Set<String> = [
        "com.apple.dock",
        "com.apple.finder",
        "com.apple.controlcenter",
        "com.apple.notificationcenterui",
        "com.apple.Spotlight",
        "com.apple.WindowManager",
        "com.apple.loginwindow"
    ]

    private func quartzDisplayRects() -> [CGRect] {
        var rects: [CGRect] = []
        for screen in NSScreen.screens {
            if let num = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber {
                let displayID = CGDirectDisplayID(num.uint32Value)
                let rect = CGDisplayBounds(displayID)
                if rect.width > 0 && rect.height > 0 {
                    rects.append(rect)
                }
            }
        }
        return rects
    }

    private func displayRect(containing bounds: CGRect, in displayRects: [CGRect]) -> CGRect? {
        let center = CGPoint(x: bounds.midX, y: bounds.midY)
        if let hit = displayRects.first(where: { $0.contains(center) }) {
            return hit
        }
        // Fallback: display with largest intersection area
        var best: CGRect?
        var bestArea: CGFloat = 0
        for rect in displayRects {
            let inter = bounds.intersection(rect)
            if !inter.isNull {
                let area = inter.width * inter.height
                if area > bestArea {
                    bestArea = area
                    best = rect
                }
            }
        }
        return best
    }

    private func detectFullscreenPresentation() -> String? {
        let myPID = ProcessInfo.processInfo.processIdentifier
        guard let frontApp = NSWorkspace.shared.frontmostApplication else {
            return nil
        }
        let frontPID = frontApp.processIdentifier
        let frontBundle = frontApp.bundleIdentifier ?? ""
        let frontIsPresenter = presentationBundleIDs.contains(frontBundle)

        guard let windowList = CGWindowListCopyWindowInfo(
            [.optionOnScreenOnly, .excludeDesktopElements],
            kCGNullWindowID
        ) as? [[String: Any]] else {
            return nil
        }

        // Use Quartz global display coordinates matching kCGWindowBounds exactly
        let displayRects = quartzDisplayRects()
        if displayRects.isEmpty {
            return nil
        }

        for win in windowList {
            guard let pid = win[kCGWindowOwnerPID as String] as? Int32, pid != myPID else {
                continue
            }

            let ownerName = win[kCGWindowOwnerName as String] as? String ?? ""
            if ownerName == "Window Server" {
                continue
            }

            let alpha = win[kCGWindowAlpha as String] as? Double ?? 1.0
            if alpha < 0.95 {
                // Ignore transparent screen watermarks / enterprise DLP overlays (e.g. Feilian)
                continue
            }

            let app = NSRunningApplication(processIdentifier: pid)
            let bundleID = app?.bundleIdentifier ?? ""
            if ignoredSystemBundleIDs.contains(bundleID) {
                continue
            }

            let layer = win[kCGWindowLayer as String] as? Int ?? 0
            guard let boundsDict = win[kCGWindowBounds as String] as? [String: Any],
                  let bounds = CGRect(dictionaryRepresentation: boundsDict as CFDictionary) else {
                continue
            }

            // Match window against the EXACT display it occupies (fixes dual-screen false positive
            // where a normal window on a 2K display was >= MacBook's smaller screen size).
            // Requiring origin alignment (minX/minY within 4pt) also excludes regular maximized windows
            // that sit below the macOS menu bar.
            guard let hostDisplay = displayRect(containing: bounds, in: displayRects) else {
                continue
            }
            let coversOwnDisplay =
                abs(bounds.minX - hostDisplay.minX) <= 4 &&
                abs(bounds.minY - hostDisplay.minY) <= 4 &&
                bounds.width >= hostDisplay.width - 4 &&
                bounds.height >= hostDisplay.height - 4
            if !coversOwnDisplay {
                continue
            }

            let appLabel = bundleID.isEmpty ? ownerName : bundleID

            // Genuine slideshow shield layer (e.g. Keynote/PowerPoint full-screen presentation)
            if layer >= Int(CGWindowLevelForKey(.screenSaverWindow)) - 500 &&
               layer < Int(CGWindowLevelForKey(.screenSaverWindow)) {
                return appLabel
            }
            // Frontmost presentation / meeting / video player app genuinely covering its entire display
            if pid == frontPID && (frontIsPresenter || (layer > 0 && layer < Int(CGWindowLevelForKey(.screenSaverWindow)))) {
                return appLabel
            }
        }
        return nil
    }
}
