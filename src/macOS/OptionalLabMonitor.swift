import Cocoa
import ApplicationServices
import Carbon
import CoreMotion

struct LabSample {
    let headPostureEnabled: Bool
    let headAuthStatus: String        // "off" | "not_determined" | "authorized" | "denied" | "unsupported"
    let headConnected: Bool
    let headCalibrated: Bool
    let downwardPitchDeg: Double      // >0 means nodding downward relative to calibrated upright baseline
    let sideTiltDeg: Double           // max(|yaw|, |roll|) relative to upright baseline

    let accessibilityEnabled: Bool
    let accessibilityTrusted: Bool
    let deltaNormalKeys: Int
    let deltaBackspaceKeys: Int
    let meanKeyDwellMs: Double?
    let browserSiteLabel: String?     // e.g. "Chrome · GitHub" (strictly sanitized, never raw title)
}

/// Manages strictly opt-in sensing modules located at the bottom of the Insights window.
/// Both modules default to OFF (`false`) so normal users NEVER see any macOS permission prompt.
@MainActor
final class OptionalLabMonitor {
    private let defaults = UserDefaults.standard
    private let headEnabledKey = "MoveNow.lab.headPostureEnabled"
    private let axEnabledKey = "MoveNow.lab.accessibilityEnabled"

    private(set) var headPostureEnabled: Bool
    private(set) var accessibilityEnabled: Bool

    // Module 1: AirPods Headphone Motion (macOS 14+)
    private var motionManagerBox: AnyObject?
    private var lastMotionUptime: TimeInterval = 0
    private var rawPitchRad: Double = 0
    private var rawYawRad: Double = 0
    private var rawRollRad: Double = 0
    private var neutralPitchRad: Double?
    private var neutralYawRad: Double?
    private var neutralRollRad: Double?
    private var calibPitchSum: Double = 0
    private var calibYawSum: Double = 0
    private var calibRollSum: Double = 0
    private var calibSamples: Int = 0

    // Module 2: Accessibility Passive Keystroke Fatigue & Sanitized Browser Site Classifier
    private var globalKeyMonitor: Any?
    private var pendingNormalKeys: Int = 0
    private var pendingBackspaceKeys: Int = 0
    private var pendingDwellSumMs: Double = 0
    private var pendingDwellCount: Int = 0
    private var keyDownTimestamps: [UInt16: TimeInterval] = [:]
    private var lastAxPollUptime: TimeInterval = 0
    private var cachedBrowserSiteLabel: String?

    private static let browserBundleIds: Set<String> = [
        "com.google.Chrome",
        "com.google.Chrome.dev",
        "com.google.Chrome.canary",
        "com.apple.Safari",
        "company.thebrowser.Browser",
        "com.microsoft.edgemac",
        "com.brave.Browser",
        "org.mozilla.firefox"
    ]

    private static let modifierKeyCodes: Set<UInt16> = [54, 55, 56, 57, 58, 59, 60, 61, 62, 63]

    private static let knownSiteKeywords: [(needle: String, label: String)] = [
        ("github", "GitHub"),
        ("gitlab", "GitLab"),
        ("feishu", "飞书文档"),
        ("飞书", "飞书文档"),
        ("lark", "Lark"),
        ("notion", "Notion"),
        ("语雀", "语雀"),
        ("yuque", "语雀"),
        ("figma", "Figma"),
        ("linear", "Linear"),
        ("jira", "Jira"),
        ("confluence", "Confluence"),
        ("stackoverflow", "Stack Overflow"),
        ("stack overflow", "Stack Overflow"),
        ("chatgpt", "ChatGPT"),
        ("claude", "Claude"),
        ("gemini", "Gemini"),
        ("deepseek", "DeepSeek"),
        ("localhost", "本地调试"),
        ("127.0.0.1", "本地调试"),
        ("vercel", "Vercel"),
        ("cloudflare", "Cloudflare"),
        ("阿里云", "阿里云"),
        ("腾讯云", "腾讯云"),
        ("google docs", "Google Docs"),
        ("google sheets", "Google Sheets"),
        ("bilibili", "哔哩哔哩"),
        ("哔哩哔哩", "哔哩哔哩"),
        ("youtube", "YouTube"),
        ("掘金", "稀土掘金"),
        ("知乎", "知乎"),
        ("v2ex", "V2EX"),
        ("小红书", "小红书"),
        ("reddit", "Reddit")
    ]

    init() {
        self.headPostureEnabled = defaults.bool(forKey: headEnabledKey)
        self.accessibilityEnabled = defaults.bool(forKey: axEnabledKey)

        if headPostureEnabled {
            startHeadMotionIfSupported()
        }
        if accessibilityEnabled {
            syncAccessibilityMonitor(promptIfNeeded: false)
        }
    }

    func setHeadPostureEnabled(_ enabled: Bool) {
        headPostureEnabled = enabled
        defaults.set(enabled, forKey: headEnabledKey)
        if enabled {
            startHeadMotionIfSupported()
        } else {
            stopHeadMotion()
        }
    }

    func setAccessibilityEnabled(_ enabled: Bool, promptForTrust: Bool) {
        accessibilityEnabled = enabled
        defaults.set(enabled, forKey: axEnabledKey)
        if enabled {
            syncAccessibilityMonitor(promptIfNeeded: promptForTrust)
        } else {
            stopAccessibilityMonitor()
        }
    }

    func openAccessibilitySettingsPrompt() {
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        let options = [key: true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(options)
        if accessibilityEnabled {
            syncAccessibilityMonitor(promptIfNeeded: false)
        }
    }

    func calibrateHeadNeutralNow() {
        guard lastMotionUptime > 0 else { return }
        neutralPitchRad = rawPitchRad
        neutralYawRad = rawYawRad
        neutralRollRad = rawRollRad
    }

    // MARK: - AirPods Motion Lifecycle

    private func startHeadMotionIfSupported() {
        guard #available(macOS 14.0, *) else { return }
        if motionManagerBox != nil { return }
        let mgr = CMHeadphoneMotionManager()
        guard mgr.isDeviceMotionAvailable else {
            motionManagerBox = mgr
            return
        }
        motionManagerBox = mgr
        calibSamples = 0
        calibPitchSum = 0
        calibYawSum = 0
        calibRollSum = 0

        mgr.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
            guard let self, let motion else { return }
            MainActor.assumeIsolated {
                self.lastMotionUptime = ProcessInfo.processInfo.systemUptime
                self.rawPitchRad = motion.attitude.pitch
                self.rawYawRad = motion.attitude.yaw
                self.rawRollRad = motion.attitude.roll

                if self.neutralPitchRad == nil {
                    self.calibPitchSum += motion.attitude.pitch
                    self.calibYawSum += motion.attitude.yaw
                    self.calibRollSum += motion.attitude.roll
                    self.calibSamples += 1
                    if self.calibSamples >= 12 {
                        let n = Double(self.calibSamples)
                        self.neutralPitchRad = self.calibPitchSum / n
                        self.neutralYawRad = self.calibYawSum / n
                        self.neutralRollRad = self.calibRollSum / n
                    }
                }
            }
        }
    }

    private func stopHeadMotion() {
        if #available(macOS 14.0, *), let mgr = motionManagerBox as? CMHeadphoneMotionManager {
            mgr.stopDeviceMotionUpdates()
        }
        motionManagerBox = nil
        lastMotionUptime = 0
        neutralPitchRad = nil
        neutralYawRad = nil
        neutralRollRad = nil
        calibSamples = 0
    }

    private func currentHeadAuthString() -> String {
        guard headPostureEnabled else { return "off" }
        guard #available(macOS 14.0, *) else { return "unsupported" }
        switch CMHeadphoneMotionManager.authorizationStatus() {
        case .authorized:
            return "authorized"
        case .denied, .restricted:
            return "denied"
        case .notDetermined:
            return "not_determined"
        @unknown default:
            return "not_determined"
        }
    }

    // MARK: - Accessibility Passive Monitor Lifecycle

    private func syncAccessibilityMonitor(promptIfNeeded: Bool) {
        let trusted: Bool
        if promptIfNeeded {
            let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
            trusted = AXIsProcessTrustedWithOptions([key: true] as CFDictionary)
        } else {
            trusted = AXIsProcessTrusted()
        }
        guard trusted else {
            stopAccessibilityMonitor()
            return
        }
        guard globalKeyMonitor == nil else { return }

        globalKeyMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.keyDown, .keyUp]) { [weak self] event in
            // Strictly skip password / secure input fields; NEVER read `event.characters`!
            if IsSecureEventInputEnabled() { return }
            let code = event.keyCode
            let isDown = (event.type == .keyDown)
            let isRepeat = event.isARepeat
            let ts = ProcessInfo.processInfo.systemUptime

            Task { @MainActor [weak self] in
                guard let self else { return }
                if Self.modifierKeyCodes.contains(code) { return }
                if isDown {
                    if !isRepeat {
                        self.keyDownTimestamps[code] = ts
                        if code == 51 || code == 117 {
                            self.pendingBackspaceKeys += 1
                        } else {
                            self.pendingNormalKeys += 1
                        }
                    }
                } else if let downTs = self.keyDownTimestamps.removeValue(forKey: code) {
                    let dwellMs = (ts - downTs) * 1000.0
                    if dwellMs >= 15.0 && dwellMs <= 480.0 {
                        self.pendingDwellSumMs += dwellMs
                        self.pendingDwellCount += 1
                    }
                }
            }
        }
    }

    private func stopAccessibilityMonitor() {
        if let mon = globalKeyMonitor {
            NSEvent.removeMonitor(mon)
            globalKeyMonitor = nil
        }
        keyDownTimestamps.removeAll()
        cachedBrowserSiteLabel = nil
    }

    private func querySanitizedBrowserSite(frontBundleId: String, frontAppName: String) -> String? {
        guard Self.browserBundleIds.contains(frontBundleId),
              let front = NSWorkspace.shared.frontmostApplication else {
            return nil
        }
        let appElem = AXUIElementCreateApplication(front.processIdentifier)
        var winRef: CFTypeRef?
        guard AXUIElementCopyAttributeValue(appElem, kAXFocusedWindowAttribute as CFString, &winRef) == .success,
              let winObj = winRef else {
            return nil
        }
        var titleRef: CFTypeRef?
        guard AXUIElementCopyAttributeValue(winObj as! AXUIElement, kAXTitleAttribute as CFString, &titleRef) == .success,
              let rawTitle = titleRef as? String,
              !rawTitle.isEmpty else {
            return nil
        }

        let shortBrowser: String
        if frontAppName.contains("Chrome") { shortBrowser = "Chrome" }
        else if frontAppName.contains("Safari") { shortBrowser = "Safari" }
        else if frontAppName.contains("Edge") { shortBrowser = "Edge" }
        else if frontAppName.contains("Arc") { shortBrowser = "Arc" }
        else { shortBrowser = frontAppName }

        let lowered = rawTitle.lowercased()
        if lowered.contains("无痕") || lowered.contains("incognito") || lowered.contains("private") {
            return nil
        }
        for entry in Self.knownSiteKeywords {
            if lowered.contains(entry.needle) {
                return "\(shortBrowser) · \(entry.label)"
            }
        }
        return "\(shortBrowser) · 网页浏览"
    }

    // MARK: - Periodic Sample Drain

    func sampleAndDrain(frontBundleId: String, frontAppName: String) -> LabSample {
        let now = ProcessInfo.processInfo.systemUptime

        // Re-check Accessibility trust periodically if user enabled toggle and just granted permission in System Settings
        let axTrusted = accessibilityEnabled ? AXIsProcessTrusted() : false
        if accessibilityEnabled && axTrusted && globalKeyMonitor == nil {
            syncAccessibilityMonitor(promptIfNeeded: false)
        } else if (!accessibilityEnabled || !axTrusted) && globalKeyMonitor != nil {
            stopAccessibilityMonitor()
        }

        if accessibilityEnabled && axTrusted {
            if now - lastAxPollUptime >= 2.0 {
                lastAxPollUptime = now
                cachedBrowserSiteLabel = querySanitizedBrowserSite(frontBundleId: frontBundleId, frontAppName: frontAppName)
            }
        } else {
            cachedBrowserSiteLabel = nil
        }

        let nKeys = pendingNormalKeys
        let bKeys = pendingBackspaceKeys
        let meanDwell: Double? = pendingDwellCount > 0 ? (pendingDwellSumMs / Double(pendingDwellCount)) : nil
        pendingNormalKeys = 0
        pendingBackspaceKeys = 0
        pendingDwellSumMs = 0
        pendingDwellCount = 0

        let headConnected = headPostureEnabled && (now - lastMotionUptime <= 3.5) && lastMotionUptime > 0
        var downDeg: Double = 0
        var sideDeg: Double = 0
        if headConnected, let np = neutralPitchRad, let ny = neutralYawRad, let nr = neutralRollRad {
            downDeg = max(0, (np - rawPitchRad) * 180.0 / .pi)
            // Wrap yaw difference into [-180, 180]
            var dy = (rawYawRad - ny) * 180.0 / .pi
            while dy > 180 { dy -= 360 }
            while dy < -180 { dy += 360 }
            let dr = (rawRollRad - nr) * 180.0 / .pi
            sideDeg = max(abs(dy), abs(dr))
        }

        return LabSample(
            headPostureEnabled: headPostureEnabled,
            headAuthStatus: currentHeadAuthString(),
            headConnected: headConnected,
            headCalibrated: neutralPitchRad != nil,
            downwardPitchDeg: (downDeg * 10).rounded() / 10,
            sideTiltDeg: (sideDeg * 10).rounded() / 10,
            accessibilityEnabled: accessibilityEnabled,
            accessibilityTrusted: axTrusted,
            deltaNormalKeys: nKeys,
            deltaBackspaceKeys: bKeys,
            meanKeyDwellMs: meanDwell,
            browserSiteLabel: cachedBrowserSiteLabel
        )
    }
}
