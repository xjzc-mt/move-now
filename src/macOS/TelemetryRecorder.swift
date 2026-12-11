import Cocoa
import CoreGraphics

/// Schema-on-Read Passive Health & Rhythm Telemetry Recorder (`telemetry-v1.json`).
/// Records 100% objective device & ergonomic signals + continuous physiological episodes
/// (0 keystroke text, 0 raw private window titles, 0 audio/video capture).
@MainActor
final class TelemetryRecorder {

    struct HourlyBucket: Codable {
        var activeInputSec: Double = 0       // <3m active keyboard/mouse engagement
        var keyActiveSec: Double = 0         // seconds with recent keyboard activity (<5s)
        var modChordHits: Int = 0            // modifier chord transitions (Cmd/Ctrl/Opt/Shift)
        var mouseClickHits: Int = 0          // mouse click transitions
        var mouseDragSec: Double = 0         // isometric pinch/drag seconds
        var scrollSec: Double = 0            // scroll wheel engagement seconds
        var mouseTravelPx: Double = 0        // pointer travel distance in logical points
        var passiveGazeSec: Double = 0       // 3m~15m quiet screen reading / watching Agent
        var meetingSec: Double = 0           // mic or camera active (online meeting / call)
        var micSec: Double = 0               // microphone active seconds
        var cameraSec: Double = 0            // camera active seconds
        var btAudioSec: Double = 0           // Bluetooth headphone/audio active seconds
        var restSec: Double = 0              // active break + away seal recovery seconds
        var awayLockedSec: Double = 0        // OS locked / asleep / >=15m away seconds
        var appSwitchCount: Int = 0          // frontmost application switches in this hour
        var microPauseCount: Int = 0         // natural 12s~90s breathing pauses between typing bursts
        var screenSwitches: Int?             // cross-monitor cursor transitions in this hour

        // Optional Lab metrics (present only when user opts into bottom Lab toggles)
        var normalKeyHits: Int?
        var backspaceHits: Int?
        var keyDwellSumMs: Double?
        var keyDwellSamples: Int?
        var headTrackedSec: Double?
        var headSlouchSec: Double?
        var headTiltSec: Double?
        var maxHeadDropDeg: Double?
    }

    struct AppStat: Codable {
        var bundleId: String
        var name: String
        var activeSec: Double = 0
        var gazeSec: Double = 0
        var meetingSec: Double = 0
        var longestSittingSec: Double = 0
        var snoozeCount: Int = 0
        var skipCount: Int = 0
        var dragSec: Double?
    }

    struct ScreenStat: Codable {
        var id: String
        var name: String
        var isBuiltin: Bool
        var isPrimary: Bool
        var relativeRole: String             // "primary" | "above" | "below" | "left" | "right" | "top_left" | "top_right" | "bottom_left" | "bottom_right" | "clamshell_external"
        var cursorSec: Double = 0
        var isPortrait: Bool?
        var relX: Double?
        var relY: Double?
        var relW: Double?
        var relH: Double?
    }

    struct BreakRecord: Codable {
        var ts: Int64
        var hour: Int
        var kind: String                     // "full" | "eye_rest"
        var quality: String                  // "away_seal" | "hands_off" | "restless" | "skipped" | "snoozed"
        var durationSec: Int
        var handsOffRatio: Double
        var workedMinBefore: Int
        var frontAppBundleId: String
        var frontAppName: String
        var sittingMinBefore: Int?           // total unbroken sitting minutes prior to this break
        var settleDelaySec: Int?             // seconds taken to release hands after prompt appeared
        var awaySec: Int?                    // total away-from-desk recovery seconds for away_seal breaks
    }

    struct EpisodeAppSlice: Codable {
        var name: String
        var sec: Int
        var mode: String                     // "active" | "gaze" | "meeting"
        var bundleId: String?
    }

    struct SittingEpisode: Codable {
        var startTs: Int64
        var endTs: Int64
        var startHHMM: String
        var endHHMM: String
        var durationSec: Int
        var inPlaceBreaks: Int               // breaks completed in-chair without standing up
        var snoozes: Int                     // snoozes during this sitting stretch
        var endReason: String                // "ongoing" | "away_seal" | "lock_away" | "idle_15m"
        var topApps: [EpisodeAppSlice]
    }

    struct WristBurstEpisode: Codable {
        var startTs: Int64
        var endTs: Int64
        var startHHMM: String
        var endHHMM: String
        var durationSec: Int
        var primaryApp: String
        var keyRatio: Double
        var modChordHits: Int
        var dragSec: Int
    }

    struct FocusEpisode: Codable {
        var startTs: Int64
        var endTs: Int64
        var startHHMM: String
        var endHHMM: String
        var durationSec: Int
        var kind: String                     // "deep_focus" | "high_switch"
        var appsSummary: String
        var switchCount: Int
        var microPauses: Int
        var gazeSec: Int
    }

    struct NeckSlouchEpisode: Codable {
        var startTs: Int64
        var endTs: Int64
        var startHHMM: String
        var endHHMM: String
        var durationSec: Int
        var avgDropDeg: Double
        var peakDropDeg: Double
        var frontAppName: String
    }

    struct TimelineEvent: Codable {
        var ts: Int64
        var timeHHMM: String
        var kind: String                     // "unlock" | "idle_freeze" | "away_reset" | "break_done" | "snooze" | "meeting_end"
        var detail: String
    }

    struct DailyRecord: Codable {
        var dayKey: String
        var firstActiveTs: Int64 = 0
        var lastActiveTs: Int64 = 0
        var longestSittingStreakSec: Double = 0
        var longestSittingPeakHour: Int = -1
        var longestUnbrokenInputSec: Double = 0
        var longestBtAudioStreakSec: Double = 0
        var longestMeetingStreakSec: Double = 0
        var longestMiddayAwaySec: Double = 0
        var lateNightActiveSec: Double = 0
        var displayTopology: String = "single"
        var hourly: [HourlyBucket] = Array(repeating: HourlyBucket(), count: 24)
        var apps: [String: AppStat] = [:]
        var screens: [String: ScreenStat] = [:]
        var breaks: [BreakRecord] = []
        var timeline: [TimelineEvent] = []

        // New Episode-level & Ergonomic Posture fields (Optional for 100% lossless backward compatibility)
        var sittingEpisodes: [SittingEpisode]?
        var wristEpisodes: [WristBurstEpisode]?
        var focusEpisodes: [FocusEpisode]?
        var neckSlouchEpisodes: [NeckSlouchEpisode]?
        var laptopPostureSec: Double?
        var externalKbSec: Double?
        var lateNightHighBrightSec: Double?
        var browserSites: [String: Double]?
    }

    private struct StoreFile: Codable {
        var version: Int = 1
        var lastWeeklyDigestKey: String?
        var days: [String: DailyRecord] = [:]
    }

    private let storeURL: URL
    private var store: StoreFile = StoreFile()
    private var dirty: Bool = false
    private var lastSaveUptime: TimeInterval = ProcessInfo.processInfo.systemUptime

    // Live streak trackers
    private var currentSittingStreakSec: Double = 0
    private var currentAppSittingSec: Double = 0
    private var currentAppBundleId: String = ""
    private var currentUnbrokenInputSec: Double = 0
    private var currentBtAudioStreakSec: Double = 0
    private var currentMeetingStreakSec: Double = 0
    private var currentMiddayAwaySec: Double = 0
    private var wasInTypingBurst: Bool = false
    private var wasMicroPaused: Bool = false
    private var wasIdleFrozen: Bool = false
    private var wasLocked: Bool = false
    private var wasAwayWaiting: Bool = false
    private var wasInMeeting: Bool = false
    private var lockedStartedUptime: TimeInterval = 0

    // Episode 1: Live Sitting Episode accumulator
    private var sitEpStartTs: Int64 = 0
    private var sitEpStartHHMM: String = ""
    private var sitEpInPlaceBreaks: Int = 0
    private var sitEpSnoozes: Int = 0
    private var sitEpApps: [String: (bundleId: String, name: String, active: Double, gaze: Double, meet: Double)] = [:]
    private var sitEpPendingGazeSec: Double = 0
    private var sitEpPendingGazeBundle: String = ""
    private var sitEpPendingGazeName: String = ""
    private var lastConfirmedAtDeskTs: Int64 = 0
    private var lastConfirmedAtDeskHHMM: String = ""
    private var unconfirmedIdleSec: Double = 0

    // Episode 2: Live Break quality & settle tracker
    private var trackingBreak: Bool = false
    private var breakKind: String = "full"
    private var breakTriggerSource: String = "scheduled"
    private var breakTotalSec: Double = 0
    private var breakHandsOffSec: Double = 0
    private var breakSettleDelaySec: Double = 0
    private var breakHasSettled: Bool = false
    private var breakWorkedMinBefore: Int = 0
    private var breakSittingMinBefore: Int = 0
    private var breakFrontBundle: String = ""
    private var breakFrontName: String = ""
    private var activeSealBreakStartTs: Int64 = 0

    // Episode 3: Live Wrist Unbroken Burst accumulator
    private var wbStartTs: Int64 = 0
    private var wbStartHHMM: String = ""
    private var wbKeySec: Double = 0
    private var wbModHits: Int = 0
    private var wbDragSec: Double = 0
    private var wbApps: [String: Double] = [:]

    // Episode 4: Rolling Cognitive Focus vs Multi-Thread Propulsion Window
    private var cogWinStartTs: Int64 = 0
    private var cogWinStartHHMM: String = ""
    private var cogWinSec: Double = 0
    private var cogWinSwitches: Int = 0
    private var cogWinPauses: Int = 0
    private var cogWinGazeSec: Double = 0
    private var cogWinPendingIdleGazeSec: Double = 0
    private var cogWinPendingIdleApp: String = ""
    private var cogWinApps: [String: Double] = [:]

    // Episode 5: Optional AirPods Neck Slouch accumulator
    private var slouchStartTs: Int64 = 0
    private var slouchStartHHMM: String = ""
    private var slouchSec: Double = 0
    private var slouchDegWeightedSum: Double = 0
    private var slouchPeakDeg: Double = 0
    private var slouchFrontApp: String = ""

    // Edge detectors
    private var prevModIdle: Double = 999
    private var prevClickIdle: Double = 999
    private var lastObservedFrontBundle: String = ""
    private var lastObservedFrontName: String = ""
    private var lastObservedScreenId: String = ""
    private var lastObservedDayKey: String = ""
    private var appIconCache: [String: String] = [:]

    static let ignoredBundleIds: Set<String> = [
        "com.movenow.app",
        "com.apple.loginwindow",
        "com.apple.UserNotificationCenter",
        "com.apple.universalcontrol",
        "com.apple.controlcenter",
        "com.apple.notificationcenterui",
        "com.apple.dock",
        "com.apple.WindowManager",
        "com.apple.Spotlight",
        "com.apple.ScreenSaver.Engine",
        "com.apple.Passwords",
        "com.apple.keychainaccess"
    ]

    private let hhmmFormatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.dateFormat = "HH:mm"
        return f
    }()

    private let dayKeyFormatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    init() {
        let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support")
        let dir = appSupport.appendingPathComponent("MoveNow", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        self.storeURL = dir.appendingPathComponent("telemetry-v1.json")
        loadFromDisk()
    }

    private func loadFromDisk() {
        guard let data = try? Data(contentsOf: storeURL),
              let decoded = try? JSONDecoder().decode(StoreFile.self, from: data) else {
            return
        }
        self.store = decoded
        healAndResumeSittingEpisodesOnLoad()
    }

    /// Coalesces sitting episodes that were split by an app restart (<15m gap), closes stale "ongoing" flags on past episodes,
    /// and resumes today's active sitting episode in memory if the restart happened within 15 minutes.
    private func healAndResumeSittingEpisodesOnLoad() {
        let now = Date()
        let nowTs = Int64(now.timeIntervalSince1970)
        let todayKey = dayKeyFormatter.string(from: now)
        var modified = false

        let cal = Calendar.current
        for (dayKey, var rec) in store.days {
            var dayModified = false

            // Clean up any pre-fix zero-span phantom FocusEpisodes (endTs - startTs < 120s while durationSec >= 300s)
            if let fList = rec.focusEpisodes {
                let cleanedFocus = fList.filter { !(($0.endTs - $0.startTs) < 120 && $0.durationSec >= 300) }
                if cleanedFocus.count != fList.count {
                    rec.focusEpisodes = cleanedFocus
                    dayModified = true
                }
            }

            guard let rawList = rec.sittingEpisodes, !rawList.isEmpty else {
                if dayModified {
                    store.days[dayKey] = rec
                    modified = true
                }
                continue
            }
            let sorted = rawList.sorted { $0.startTs < $1.startTs }
            var merged: [SittingEpisode] = []

            for ep in sorted {
                if var prev = merged.last,
                   prev.endReason == "ongoing",
                   ep.startTs >= prev.endTs,
                   (ep.startTs - prev.endTs) < 900 {
                    // App restarted while user stayed at desk (<15m gap): merge into one continuous sitting episode!
                    prev.endTs = ep.endTs
                    prev.endHHMM = ep.endHHMM
                    prev.durationSec += ep.durationSec
                    prev.inPlaceBreaks += ep.inPlaceBreaks
                    prev.snoozes += ep.snoozes
                    prev.endReason = ep.endReason

                    var combinedApps: [String: EpisodeAppSlice] = [:]
                    for a in prev.topApps {
                        let key = a.bundleId ?? a.name
                        combinedApps[key] = a
                    }
                    for a in ep.topApps {
                        let key = a.bundleId ?? a.name
                        if var existing = combinedApps[key] {
                            existing.sec += a.sec
                            combinedApps[key] = existing
                        } else {
                            combinedApps[key] = a
                        }
                    }
                    prev.topApps = combinedApps.values
                        .sorted { $0.sec > $1.sec }
                        .prefix(5)
                        .map { $0 }

                    merged[merged.count - 1] = prev
                    if Double(prev.durationSec) > rec.longestSittingStreakSec {
                        rec.longestSittingStreakSec = Double(prev.durationSec)
                    }
                    modified = true
                } else {
                    merged.append(ep)
                }
            }

            for i in merged.indices {
                let isLastOfToday = (dayKey == todayKey && i == merged.count - 1)
                if merged[i].endReason == "ongoing" {
                    if isLastOfToday && (nowTs - merged[i].endTs) < 900 {
                        // Seamlessly resume this active sitting session in memory!
                        let active = merged[i]
                        sitEpStartTs = active.startTs
                        sitEpStartHHMM = active.startHHMM
                        currentSittingStreakSec = Double(active.durationSec)
                        sitEpInPlaceBreaks = active.inPlaceBreaks
                        sitEpSnoozes = active.snoozes
                        lastConfirmedAtDeskTs = active.endTs
                        lastConfirmedAtDeskHHMM = active.endHHMM
                        sitEpApps.removeAll()
                        for slice in active.topApps {
                            let bid = slice.bundleId ?? slice.name
                            let isMeet = slice.mode == "meeting"
                            let isGaze = slice.mode == "gaze"
                            sitEpApps[bid] = (
                                bundleId: bid,
                                name: slice.name,
                                active: (!isMeet && !isGaze) ? Double(slice.sec) : 0,
                                gaze: isGaze ? Double(slice.sec) : 0,
                                meet: isMeet ? Double(slice.sec) : 0
                            )
                        }
                    } else {
                        merged[i].endReason = "idle_15m"
                        modified = true
                    }
                }
            }

            // Realign longestSittingStreakSec & longestMiddayAwaySec with true rolled-back episodes
            if let peakEp = merged.max(by: { $0.durationSec < $1.durationSec }) {
                let trueMaxSec = Double(peakEp.durationSec)
                if abs(rec.longestSittingStreakSec - trueMaxSec) > 30 {
                    rec.longestSittingStreakSec = trueMaxSec
                    rec.longestSittingPeakHour = Int(peakEp.startHHMM.prefix(2)) ?? rec.longestSittingPeakHour
                    dayModified = true
                }
            }
            if let dayDate = dayKeyFormatter.date(from: dayKey) {
                let dayStartTs = Int64(cal.startOfDay(for: dayDate).timeIntervalSince1970)
                let daytimeEps = merged.filter { $0.startTs >= dayStartTs + 5 * 3600 && $0.durationSec >= 600 }
                if !daytimeEps.isEmpty {
                    var maxGapSec: Double = 0
                    if daytimeEps.count >= 2 {
                        for idx in 1..<daytimeEps.count {
                            let gap = Double(daytimeEps[idx].startTs - daytimeEps[idx - 1].endTs)
                            if gap >= 900 && gap <= 4 * 3600 && gap > maxGapSec {
                                maxGapSec = gap
                            }
                        }
                    }
                    for br in rec.breaks where br.quality == "away_seal" {
                        if let aw = br.awaySec, Double(aw) > maxGapSec, Double(aw) <= 4 * 3600 {
                            maxGapSec = Double(aw)
                        }
                    }
                    if abs(rec.longestMiddayAwaySec - maxGapSec) > 60 {
                        rec.longestMiddayAwaySec = maxGapSec
                        dayModified = true
                    }
                }
            }

            rec.sittingEpisodes = merged
            store.days[dayKey] = rec
            if dayModified { modified = true }
        }

        if modified {
            dirty = true
            flushNow()
        }
    }

    func activeOngoingWorkSeedSec() -> Double {
        guard sitEpStartTs > 0, currentSittingStreakSec > 0 else { return 0 }
        let todayKey = dayKeyFormatter.string(from: Date())
        if let rec = store.days[todayKey],
           let lastBr = rec.breaks.last(where: { $0.ts >= sitEpStartTs && $0.quality != "snoozed" }) {
            let nowTs = Int64(Date().timeIntervalSince1970)
            return max(0, Double(nowTs - lastBr.ts))
        }
        return currentSittingStreakSec
    }

    func flushNow() {
        guard dirty else { return }
        if let data = try? JSONEncoder().encode(store) {
            try? data.write(to: storeURL, options: .atomic)
            dirty = false
            lastSaveUptime = ProcessInfo.processInfo.systemUptime
        }
    }

    private func withDay(_ dayKey: String, mutate: (inout DailyRecord) -> Void) {
        var rec = store.days[dayKey] ?? DailyRecord(dayKey: dayKey)
        if rec.hourly.count != 24 {
            rec.hourly = Array(repeating: HourlyBucket(), count: 24)
        }
        mutate(&rec)
        store.days[dayKey] = rec
        dirty = true
    }

    private func appendTimeline(_ rec: inout DailyRecord, now: Date, kind: String, detail: String) {
        let ev = TimelineEvent(
            ts: Int64(now.timeIntervalSince1970),
            timeHHMM: hhmmFormatter.string(from: now),
            kind: kind,
            detail: detail
        )
        rec.timeline.append(ev)
        if rec.timeline.count > 200 {
            rec.timeline.removeFirst(rec.timeline.count - 200)
        }
    }

    // MARK: - Episode Upsert & Finalization Helpers

    private func upsertSittingEpisode(_ rec: inout DailyRecord, now: Date, nowTs: Int64, endReason: String, rollBackUnconfirmedIdle: Bool = false) {
        let effectiveDur = rollBackUnconfirmedIdle
            ? max(0.0, currentSittingStreakSec - unconfirmedIdleSec)
            : currentSittingStreakSec
        guard sitEpStartTs > 0, effectiveDur >= 180.0 else { return }

        var effectiveApps = sitEpApps
        if !rollBackUnconfirmedIdle && sitEpPendingGazeSec > 0 && !sitEpPendingGazeBundle.isEmpty {
            var cur = effectiveApps[sitEpPendingGazeBundle] ?? (
                bundleId: sitEpPendingGazeBundle,
                name: sitEpPendingGazeName,
                active: 0,
                gaze: 0,
                meet: 0
            )
            cur.gaze += sitEpPendingGazeSec
            effectiveApps[sitEpPendingGazeBundle] = cur
        }

        let slices: [EpisodeAppSlice] = effectiveApps.values
            .map { item -> (EpisodeAppSlice, Double) in
                let total = item.active + item.gaze + item.meet
                let domMode: String
                if item.meet >= item.active && item.meet >= item.gaze { domMode = "meeting" }
                else if item.gaze > item.active { domMode = "gaze" }
                else { domMode = "active" }
                return (EpisodeAppSlice(name: item.name, sec: Int(round(total)), mode: domMode, bundleId: item.bundleId), total)
            }
            .filter { $0.1 >= 20 }
            .sorted { $0.1 > $1.1 }
            .prefix(4)
            .map(\.0)

        let effEndTs = (rollBackUnconfirmedIdle && lastConfirmedAtDeskTs >= sitEpStartTs) ? lastConfirmedAtDeskTs : nowTs
        let effEndHHMM = (rollBackUnconfirmedIdle && !lastConfirmedAtDeskHHMM.isEmpty) ? lastConfirmedAtDeskHHMM : hhmmFormatter.string(from: now)

        let ep = SittingEpisode(
            startTs: sitEpStartTs,
            endTs: effEndTs,
            startHHMM: sitEpStartHHMM,
            endHHMM: effEndHHMM,
            durationSec: Int(round(effectiveDur)),
            inPlaceBreaks: sitEpInPlaceBreaks,
            snoozes: sitEpSnoozes,
            endReason: endReason,
            topApps: slices
        )
        var list = rec.sittingEpisodes ?? []
        // Invariant: no earlier episode may ever retain "ongoing" once a newer episode exists
        for i in list.indices where list[i].startTs != sitEpStartTs && list[i].endReason == "ongoing" {
            list[i].endReason = "idle_15m"
        }
        if let idx = list.firstIndex(where: { $0.startTs == sitEpStartTs }) {
            list[idx] = ep
        } else {
            list.append(ep)
            if list.count > 18 {
                list.removeFirst(list.count - 18)
            }
        }
        rec.sittingEpisodes = list
    }

    private func resetSittingEpisode(_ rec: inout DailyRecord, now: Date, nowTs: Int64, reason: String) {
        let walkedAwayWithoutResuming = unconfirmedIdleSec >= 45.0
        if currentSittingStreakSec >= 180.0 {
            upsertSittingEpisode(&rec, now: now, nowTs: nowTs, endReason: reason, rollBackUnconfirmedIdle: walkedAwayWithoutResuming)
        } else if var list = rec.sittingEpisodes, let idx = list.firstIndex(where: { $0.startTs == sitEpStartTs }) {
            list.remove(at: idx)
            rec.sittingEpisodes = list
        }
        currentSittingStreakSec = 0
        currentAppSittingSec = 0
        sitEpStartTs = 0
        sitEpStartHHMM = ""
        sitEpInPlaceBreaks = 0
        sitEpSnoozes = 0
        unconfirmedIdleSec = 0
        sitEpPendingGazeSec = 0
        sitEpPendingGazeBundle = ""
        sitEpPendingGazeName = ""
        sitEpApps.removeAll()
    }

    private func upsertWristBurstEpisode(_ rec: inout DailyRecord, now: Date, nowTs: Int64) {
        guard wbStartTs > 0, currentUnbrokenInputSec >= 120.0 else { return }
        let topApp = wbApps.max(by: { $0.value < $1.value })?.key ?? "桌面输入"
        let ratio = min(1.0, max(0.0, wbKeySec / max(1.0, currentUnbrokenInputSec)))
        let ep = WristBurstEpisode(
            startTs: wbStartTs,
            endTs: nowTs,
            startHHMM: wbStartHHMM,
            endHHMM: hhmmFormatter.string(from: now),
            durationSec: Int(round(currentUnbrokenInputSec)),
            primaryApp: topApp,
            keyRatio: (ratio * 100).rounded() / 100,
            modChordHits: wbModHits,
            dragSec: Int(round(wbDragSec))
        )
        var list = rec.wristEpisodes ?? []
        if let idx = list.firstIndex(where: { $0.startTs == wbStartTs }) {
            list[idx] = ep
        } else {
            list.append(ep)
            if list.count > 16 {
                // Drop shortest burst if full so peak bursts are never lost
                if let minIdx = list.enumerated().min(by: { $0.element.durationSec < $1.element.durationSec })?.offset {
                    list.remove(at: minIdx)
                }
            }
        }
        rec.wristEpisodes = list
    }

    private func resetWristBurst(_ rec: inout DailyRecord, now: Date, nowTs: Int64) {
        if currentUnbrokenInputSec >= 120.0 {
            upsertWristBurstEpisode(&rec, now: now, nowTs: nowTs)
        }
        currentUnbrokenInputSec = 0
        wbStartTs = 0
        wbStartHHMM = ""
        wbKeySec = 0
        wbModHits = 0
        wbDragSec = 0
        wbApps.removeAll()
    }

    private func flushCognitiveWindowIfReady(_ rec: inout DailyRecord, now: Date, nowTs: Int64, forceClose: Bool, walkedAway: Bool = false) {
        if walkedAway {
            // Always discard unconfirmed idle tail on away, even when cogWinStartTs == 0!
            cogWinPendingIdleGazeSec = 0
            cogWinPendingIdleApp = ""
        }
        guard cogWinStartTs > 0 else { return }
        if !forceClose && cogWinSec < 480.0 {
            return
        }
        defer {
            cogWinStartTs = 0
            cogWinStartHHMM = ""
            cogWinSec = 0
            cogWinSwitches = 0
            cogWinPauses = 0
            cogWinGazeSec = 0
            cogWinPendingIdleGazeSec = 0
            cogWinPendingIdleApp = ""
            cogWinApps.removeAll()
        }
        guard cogWinSec >= 300.0 else { return }

        let sortedApps = cogWinApps.sorted { $0.value > $1.value }
        let totalAppSec = max(1.0, sortedApps.reduce(0.0) { $0 + $1.value })
        let topShare = (sortedApps.first?.value ?? 0) / totalAppSec
        let switchesPerHour = Double(cogWinSwitches) / max(0.08, cogWinSec / 3600.0)

        let kind: String?
        let summary: String
        if switchesPerHour <= 36.0 && topShare >= 0.60, let first = sortedApps.first {
            kind = "deep_focus"
            let pct = Int(round(topShare * 100))
            summary = sortedApps.count >= 2 && (sortedApps[1].value / totalAppSec) >= 0.18
                ? "\(first.key) (\(pct)%) + \(sortedApps[1].key)"
                : "\(first.key) (\(pct)%)"
        } else if switchesPerHour >= 60.0 && sortedApps.count >= 2 {
            kind = "high_switch"
            summary = sortedApps.prefix(3).map(\.key).joined(separator: " ↔ ")
        } else {
            kind = nil
            summary = ""
        }

        guard let resolvedKind = kind else { return }
        let effEndTs = (walkedAway && lastConfirmedAtDeskTs >= cogWinStartTs) ? lastConfirmedAtDeskTs : nowTs
        let endHHMM = (walkedAway && !lastConfirmedAtDeskHHMM.isEmpty) ? lastConfirmedAtDeskHHMM : hhmmFormatter.string(from: now)
        var list = rec.focusEpisodes ?? []

        // Merge with immediately preceding episode of same kind if gap <= 4 minutes
        if let lastIdx = list.indices.last,
           list[lastIdx].kind == resolvedKind,
           (cogWinStartTs - list[lastIdx].endTs) <= 240 {
            list[lastIdx].endTs = effEndTs
            list[lastIdx].endHHMM = endHHMM
            list[lastIdx].durationSec += Int(round(cogWinSec))
            list[lastIdx].switchCount += cogWinSwitches
            list[lastIdx].microPauses += cogWinPauses
            list[lastIdx].gazeSec += Int(round(cogWinGazeSec))
        } else {
            list.append(FocusEpisode(
                startTs: cogWinStartTs,
                endTs: effEndTs,
                startHHMM: cogWinStartHHMM,
                endHHMM: endHHMM,
                durationSec: Int(round(cogWinSec)),
                kind: resolvedKind,
                appsSummary: summary,
                switchCount: cogWinSwitches,
                microPauses: cogWinPauses,
                gazeSec: Int(round(cogWinGazeSec))
            ))
            if list.count > 18 {
                list.removeFirst(list.count - 18)
            }
        }
        rec.focusEpisodes = list
    }

    private func resetNeckSlouch(_ rec: inout DailyRecord, now: Date, nowTs: Int64) {
        if slouchStartTs > 0 && slouchSec >= 90.0 {
            let avgDeg = ((slouchDegWeightedSum / max(1.0, slouchSec)) * 10).rounded() / 10
            var list = rec.neckSlouchEpisodes ?? []
            let ep = NeckSlouchEpisode(
                startTs: slouchStartTs,
                endTs: nowTs,
                startHHMM: slouchStartHHMM,
                endHHMM: hhmmFormatter.string(from: now),
                durationSec: Int(round(slouchSec)),
                avgDropDeg: avgDeg,
                peakDropDeg: (slouchPeakDeg * 10).rounded() / 10,
                frontAppName: slouchFrontApp
            )
            if let idx = list.firstIndex(where: { $0.startTs == slouchStartTs }) {
                list[idx] = ep
            } else {
                list.append(ep)
                if list.count > 14 { list.removeFirst(list.count - 14) }
            }
            rec.neckSlouchEpisodes = list
        }
        slouchStartTs = 0
        slouchStartHHMM = ""
        slouchSec = 0
        slouchDegWeightedSum = 0
        slouchPeakDeg = 0
        slouchFrontApp = ""
    }

    // MARK: - Break Transition Helpers & Non-Tick Action Ingestion

    private func beginTrackedBreak(
        prevSnapshot: [String: Any],
        nextSnapshot: [String: Any],
        frontBundleId: String,
        frontAppName: String
    ) {
        trackingBreak = true
        breakKind = nextSnapshot["breakKind"] as? String ?? "full"
        breakTriggerSource = nextSnapshot["breakTriggerSource"] as? String ?? "scheduled"
        breakTotalSec = 0
        breakHandsOffSec = 0
        breakSettleDelaySec = 0
        breakHasSettled = false
        let prevWorked = (prevSnapshot["workElapsedSec"] as? Double)
            ?? (nextSnapshot["workElapsedSec"] as? Double)
            ?? 0
        breakWorkedMinBefore = max(1, Int(round(prevWorked / 60.0)))
        breakSittingMinBefore = max(breakWorkedMinBefore, Int(round(currentSittingStreakSec / 60.0)))
        let validFront = !frontBundleId.isEmpty && !Self.ignoredBundleIds.contains(frontBundleId)
        breakFrontBundle = validFront ? frontBundleId : lastObservedFrontBundle
        breakFrontName = validFront ? frontAppName : lastObservedFrontName
    }

    private func recordPreAlertSnooze(
        _ rec: inout DailyRecord,
        now: Date,
        nowTs: Int64,
        hour: Int,
        prevSnapshot: [String: Any],
        events: [EngineEvent],
        frontBundleId: String,
        frontAppName: String
    ) {
        let snoozeEv = events.first { $0.type == "snoozed" }
        let kind = (snoozeEv?.payload["breakKind"] as? String)
            ?? (prevSnapshot["pendingBreakKind"] as? String)
            ?? "full"
        let prevWorked = (prevSnapshot["workElapsedSec"] as? Double) ?? 0
        let workedMin = max(1, Int(round(prevWorked / 60.0)))
        let sitMin = max(workedMin, Int(round(currentSittingStreakSec / 60.0)))
        let validFront = !frontBundleId.isEmpty && !Self.ignoredBundleIds.contains(frontBundleId)
        let effBundle = validFront ? frontBundleId : lastObservedFrontBundle
        let effName = validFront ? frontAppName : lastObservedFrontName

        sitEpSnoozes += 1
        if !effBundle.isEmpty {
            var st = rec.apps[effBundle] ?? AppStat(bundleId: effBundle, name: effName)
            st.snoozeCount += 1
            rec.apps[effBundle] = st
        }
        let appSuffix = effName.isEmpty ? "" : "（\(effName)）"
        appendTimeline(&rec, now: now, kind: "snooze", detail: "先忙完这阵\(appSuffix)")
        rec.breaks.append(BreakRecord(
            ts: nowTs,
            hour: hour,
            kind: kind,
            quality: "snoozed",
            durationSec: 0,
            handsOffRatio: 0,
            workedMinBefore: workedMin,
            frontAppBundleId: effBundle,
            frontAppName: effName,
            sittingMinBefore: sitMin,
            settleDelaySec: 0
        ))
        if rec.breaks.count > 80 {
            rec.breaks.removeFirst(rec.breaks.count - 80)
        }
    }

    private func finalizeTrackedBreak(
        _ rec: inout DailyRecord,
        now: Date,
        nowTs: Int64,
        hour: Int,
        prevSnapshot: [String: Any],
        nextSnapshot: [String: Any],
        events: [EngineEvent]
    ) {
        guard trackingBreak else { return }
        trackingBreak = false
        let phase = nextSnapshot["phase"] as? String ?? "working"
        let quietPending = (nextSnapshot["quietSealPending"] as? Bool) ?? false
        let enteredSeal = events.contains { $0.type == "enter_sealed_mode" } || (phase == "sealed" && !quietPending)
        let wasSnoozed = events.contains { $0.type == "snoozed" }
        let prevBreakRem = (prevSnapshot["breakRemainingSec"] as? Double) ?? 0
        let wasSkipped = events.contains { $0.type == "break_skipped" } || (breakTotalSec < 8.0 && prevBreakRem > 5.0)

        // Exempt early-cancelled user-initiated manual breaks from negative snooze/skip penalties
        if breakTriggerSource == "manual" && !enteredSeal && (wasSnoozed || wasSkipped) {
            if breakTotalSec < 10.0 {
                rec.hourly[hour].restSec = max(0, rec.hourly[hour].restSec - breakTotalSec)
            }
            return
        }

        let ratio = breakTotalSec > 0 ? min(1.0, breakHandsOffSec / breakTotalSec) : 1.0
        let quality: String
        if enteredSeal {
            quality = "away_seal"
            activeSealBreakStartTs = nowTs - Int64(round(breakTotalSec))
            resetSittingEpisode(&rec, now: now, nowTs: nowTs, reason: "away_seal")
        } else if wasSnoozed {
            quality = "snoozed"
            sitEpSnoozes += 1
        } else if wasSkipped {
            quality = "skipped"
            sitEpSnoozes += 1
        } else if ratio >= 0.72 {
            quality = "hands_off"
            sitEpInPlaceBreaks += 1
        } else {
            quality = "restless"
            sitEpInPlaceBreaks += 1
        }

        if quality == "snoozed" || quality == "skipped" {
            if !breakFrontBundle.isEmpty {
                var st = rec.apps[breakFrontBundle] ?? AppStat(bundleId: breakFrontBundle, name: breakFrontName)
                if quality == "snoozed" { st.snoozeCount += 1 } else { st.skipCount += 1 }
                rec.apps[breakFrontBundle] = st
            }
            let appSuffix = breakFrontName.isEmpty ? "" : "（\(breakFrontName)）"
            appendTimeline(&rec, now: now, kind: "snooze", detail: quality == "snoozed" ? "先忙完这阵\(appSuffix)" : "跳过本轮休息\(appSuffix)")
        } else {
            let qText: String
            if enteredSeal {
                qText = "离座封存回血"
            } else if quality == "hands_off" {
                qText = "完成原位松手放松"
            } else {
                qText = "半松手轻度小憩"
            }
            appendTimeline(&rec, now: now, kind: "break_done", detail: "\(qText) \(Int(round(breakTotalSec)))s")
        }

        rec.breaks.append(BreakRecord(
            ts: nowTs,
            hour: hour,
            kind: breakKind,
            quality: quality,
            durationSec: Int(round(breakTotalSec)),
            handsOffRatio: (ratio * 100).rounded() / 100,
            workedMinBefore: breakWorkedMinBefore,
            frontAppBundleId: breakFrontBundle,
            frontAppName: breakFrontName,
            sittingMinBefore: breakSittingMinBefore,
            settleDelaySec: Int(round(breakSettleDelaySec))
        ))
        if rec.breaks.count > 80 {
            rec.breaks.removeFirst(rec.breaks.count - 80)
        }
    }

    func recordActionTransition(
        sensor: SensorReading?,
        prevSnapshot: [String: Any],
        nextSnapshot: [String: Any],
        events: [EngineEvent]
    ) {
        let now = Date()
        let cal = Calendar.current
        let hour = max(0, min(23, cal.component(.hour, from: now)))
        let nowTs = Int64(now.timeIntervalSince1970)
        let dayKey = (nextSnapshot["dayKey"] as? String) ?? sensor?.dayKey ?? dayKeyFormatter.string(from: now)
        let prevPhase = prevSnapshot["phase"] as? String ?? "working"
        let nextPhase = nextSnapshot["phase"] as? String ?? "working"
        let prevIsPreview = (prevSnapshot["isPreview"] as? Bool) ?? false
        let nextIsPreview = (nextSnapshot["isPreview"] as? Bool) ?? false
        let frontBundle = sensor?.frontAppBundleId ?? lastObservedFrontBundle
        let frontName = sensor?.frontAppName ?? lastObservedFrontName

        withDay(dayKey) { rec in
            if trackingBreak && (nextPhase != "resting" || nextIsPreview || events.contains(where: { $0.type == "show_break" })) {
                finalizeTrackedBreak(&rec, now: now, nowTs: nowTs, hour: hour, prevSnapshot: prevSnapshot, nextSnapshot: nextSnapshot, events: events)
            } else if prevPhase == "pre_alert" && !prevIsPreview && events.contains(where: { $0.type == "snoozed" }) {
                recordPreAlertSnooze(&rec, now: now, nowTs: nowTs, hour: hour, prevSnapshot: prevSnapshot, events: events, frontBundleId: frontBundle, frontAppName: frontName)
            }

            if nextPhase == "resting" && !nextIsPreview && !trackingBreak {
                beginTrackedBreak(prevSnapshot: prevSnapshot, nextSnapshot: nextSnapshot, frontBundleId: frontBundle, frontAppName: frontName)
            }

            if prevPhase == "sealed" && nextPhase != "sealed" && activeSealBreakStartTs > 0 {
                if let lastIdx = rec.breaks.indices.last, rec.breaks[lastIdx].quality == "away_seal" {
                    let fullAway = Int(max(Int64(rec.breaks[lastIdx].durationSec), nowTs - activeSealBreakStartTs))
                    if fullAway <= 4 * 3600 {
                        rec.breaks[lastIdx].awaySec = fullAway
                    }
                }
                activeSealBreakStartTs = 0
            }
        }
    }

    // MARK: - Main Tick Ingestion

    func recordTick(
        sensor: SensorReading,
        lab: LabSample,
        prevSnapshot: [String: Any],
        nextSnapshot: [String: Any],
        events: [EngineEvent]
    ) {
        let dt = max(0.05, min(10.0, sensor.dtSec))
        let now = Date()
        let cal = Calendar.current
        let hour = max(0, min(23, cal.component(.hour, from: now)))
        let minute = cal.component(.minute, from: now)
        let nowTs = Int64(now.timeIntervalSince1970)
        let phase = nextSnapshot["phase"] as? String ?? "working"
        let prevPhase = prevSnapshot["phase"] as? String ?? "working"
        let idlePaused = nextSnapshot["idlePaused"] as? Bool ?? false
        let minIdle = min(sensor.secondsSinceLastKey, sensor.secondsSinceLastMouse)
        let isValidApp = !sensor.frontAppBundleId.isEmpty && !Self.ignoredBundleIds.contains(sensor.frontAppBundleId)

        let modEdge = sensor.secondsSinceLastModifier < 0.65 && sensor.secondsSinceLastModifier + 0.08 < prevModIdle
        let clickEdge = sensor.secondsSinceLastClick < 0.65 && sensor.secondsSinceLastClick + 0.08 < prevClickIdle
        prevModIdle = sensor.secondsSinceLastModifier
        prevClickIdle = sensor.secondsSinceLastClick

        // Clean midnight rollover: close previous day's active episodes at 23:59 so yesterday's startTs never leaks into today!
        if !lastObservedDayKey.isEmpty && lastObservedDayKey != sensor.dayKey {
            let todayStart = cal.startOfDay(for: now)
            let prevEndDate = todayStart.addingTimeInterval(-1)
            let prevEndTs = Int64(prevEndDate.timeIntervalSince1970)
            withDay(lastObservedDayKey) { prevRec in
                flushCognitiveWindowIfReady(&prevRec, now: prevEndDate, nowTs: prevEndTs, forceClose: true)
                resetWristBurst(&prevRec, now: prevEndDate, nowTs: prevEndTs)
                resetNeckSlouch(&prevRec, now: prevEndDate, nowTs: prevEndTs)
                resetSittingEpisode(&prevRec, now: prevEndDate, nowTs: prevEndTs, reason: "lock_away")
            }
        }
        lastObservedDayKey = sensor.dayKey

        withDay(sensor.dayKey) { rec in
            rec.displayTopology = sensor.displayTopology

            // Ingest Optional Lab keystroke fatigue counts (zero keystroke text)
            if lab.deltaNormalKeys > 0 || lab.deltaBackspaceKeys > 0 {
                rec.hourly[hour].normalKeyHits = (rec.hourly[hour].normalKeyHits ?? 0) + lab.deltaNormalKeys
                rec.hourly[hour].backspaceHits = (rec.hourly[hour].backspaceHits ?? 0) + lab.deltaBackspaceKeys
            }
            if let meanDwell = lab.meanKeyDwellMs {
                rec.hourly[hour].keyDwellSumMs = (rec.hourly[hour].keyDwellSumMs ?? 0) + meanDwell
                rec.hourly[hour].keyDwellSamples = (rec.hourly[hour].keyDwellSamples ?? 0) + 1
            }

            // 1. Track App Switches (excluding background system helpers)
            if isValidApp &&
               sensor.frontAppBundleId != lastObservedFrontBundle &&
               !sensor.isLockedOrAsleep {
                if !lastObservedFrontBundle.isEmpty {
                    rec.hourly[hour].appSwitchCount += 1
                    cogWinSwitches += 1
                }
                lastObservedFrontBundle = sensor.frontAppBundleId
                lastObservedFrontName = sensor.frontAppName
                currentAppSittingSec = 0
                currentAppBundleId = sensor.frontAppBundleId
            }

            // 2. Lock / Unlock transitions & Midday Away recovery (only AFTER daytime work >=05:00 has begun!)
            let dayStartTs = Int64(cal.startOfDay(for: now).timeIntervalSince1970)
            let hasStartedDaytimeWork = rec.lastActiveTs >= dayStartTs + 5 * 3600
            if sensor.isLockedOrAsleep {
                if !wasLocked {
                    wasLocked = true
                    lockedStartedUptime = ProcessInfo.processInfo.systemUptime
                    flushCognitiveWindowIfReady(&rec, now: now, nowTs: nowTs, forceClose: true, walkedAway: true)
                    resetWristBurst(&rec, now: now, nowTs: nowTs)
                    resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                    resetSittingEpisode(&rec, now: now, nowTs: nowTs, reason: "lock_away")
                }
                rec.hourly[hour].awayLockedSec += dt
                currentBtAudioStreakSec = 0
                currentMeetingStreakSec = 0
                if hasStartedDaytimeWork && ((hour == 11 && minute >= 30) || hour == 12 || hour == 13) {
                    currentMiddayAwaySec += dt
                    if currentMiddayAwaySec > rec.longestMiddayAwaySec {
                        rec.longestMiddayAwaySec = currentMiddayAwaySec
                    }
                }
                return
            } else if wasLocked {
                wasLocked = false
                let awayDurSec = max(0.0, ProcessInfo.processInfo.systemUptime - lockedStartedUptime)
                let awayMins = Int(round(awayDurSec / 60.0))
                if hasStartedDaytimeWork && awayMins >= 15 && awayMins <= 240 && hour >= 11 && hour <= 15 {
                    if awayDurSec > rec.longestMiddayAwaySec {
                        rec.longestMiddayAwaySec = awayDurSec
                    }
                }
                currentMiddayAwaySec = 0
                if activeSealBreakStartTs > 0, let lastIdx = rec.breaks.indices.last, rec.breaks[lastIdx].quality == "away_seal" {
                    let fullAway = Int(max(Int64(rec.breaks[lastIdx].durationSec), nowTs - activeSealBreakStartTs))
                    if fullAway <= 4 * 3600 {
                        rec.breaks[lastIdx].awaySec = fullAway
                    }
                    activeSealBreakStartTs = 0
                }
                if awayMins >= 240 {
                    appendTimeline(&rec, now: now, kind: "unlock", detail: "长休归来入座 · 新一轮起算")
                } else if awayMins >= 60 {
                    let h = awayMins / 60
                    let m = awayMins % 60
                    let durText = m > 0 ? "\(h)h\(m)m" : "\(h)h"
                    appendTimeline(&rec, now: now, kind: "unlock", detail: "锁屏离座 \(durText) 归来 · 新一轮起算")
                } else if awayMins >= 2 {
                    appendTimeline(&rec, now: now, kind: "unlock", detail: "锁屏离座 \(awayMins)m 归来 · 新一轮起算")
                }
            }

            // 3. Break / Sealed Recovery vs Active Sitting (Quick Preview is excluded from real health telemetry)
            let quietSealPending = (nextSnapshot["quietSealPending"] as? Bool) ?? false
            let isPreview = (nextSnapshot["isPreview"] as? Bool) ?? false
            if (phase == "resting" || phase == "sealed") && !quietSealPending && !isPreview {
                rec.hourly[hour].restSec += dt
                resetWristBurst(&rec, now: now, nowTs: nowTs)
                if phase == "resting" {
                    if !trackingBreak {
                        beginTrackedBreak(
                            prevSnapshot: prevSnapshot,
                            nextSnapshot: nextSnapshot,
                            frontBundleId: sensor.frontAppBundleId,
                            frontAppName: sensor.frontAppName
                        )
                    }
                    breakTotalSec += dt
                    let handsOffPaused = nextSnapshot["handsOffPaused"] as? Bool ?? false
                    if !handsOffPaused && minIdle >= 1.2 {
                        breakHandsOffSec += dt
                        if breakHandsOffSec >= 2.0 {
                            breakHasSettled = true
                        }
                    } else if !breakHasSettled {
                        breakSettleDelaySec += dt
                    }
                }
                if phase == "sealed" {
                    flushCognitiveWindowIfReady(&rec, now: now, nowTs: nowTs, forceClose: true, walkedAway: true)
                    resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                    resetSittingEpisode(&rec, now: now, nowTs: nowTs, reason: "away_seal")
                    if hasStartedDaytimeWork && ((hour == 11 && minute >= 30) || hour == 12 || hour == 13) {
                        currentMiddayAwaySec += dt
                        if currentMiddayAwaySec > rec.longestMiddayAwaySec {
                            rec.longestMiddayAwaySec = currentMiddayAwaySec
                        }
                    }
                }
            }

            if let confirmEv = events.first(where: { $0.type == "quiet_seal_confirmed" }) {
                let rawRollback = (confirmEv.payload["rollbackSec"] as? Double) ?? 240.0
                let pendingLeadSec = 7.0
                let prevWorked = (prevSnapshot["workElapsedSec"] as? Double) ?? 0
                let workedMin = max(1, Int(round(max(0, prevWorked - rawRollback) / 60.0)))
                let sitMin = max(workedMin, Int(round(max(0, currentSittingStreakSec - unconfirmedIdleSec) / 60.0)))

                var remToDeduct = rawRollback
                let gazeDeduct = min(rec.hourly[hour].passiveGazeSec, min(60.0, remToDeduct))
                rec.hourly[hour].passiveGazeSec -= gazeDeduct
                remToDeduct -= gazeDeduct
                let activeDeduct = min(rec.hourly[hour].activeInputSec, remToDeduct)
                rec.hourly[hour].activeInputSec -= activeDeduct
                rec.hourly[hour].restSec += (rawRollback + pendingLeadSec)

                if isValidApp, var st = rec.apps[sensor.frontAppBundleId] {
                    let appGazeDeduct = min(st.gazeSec, 60.0)
                    st.gazeSec -= appGazeDeduct
                    let appActDeduct = min(st.activeSec, max(0, rawRollback - appGazeDeduct))
                    st.activeSec -= appActDeduct
                    rec.apps[sensor.frontAppBundleId] = st
                }

                let totalAwaySoFar = Int(round(rawRollback + pendingLeadSec))
                activeSealBreakStartTs = nowTs - Int64(totalAwaySoFar)
                flushCognitiveWindowIfReady(&rec, now: now, nowTs: nowTs, forceClose: true, walkedAway: true)
                resetWristBurst(&rec, now: now, nowTs: nowTs)
                resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                resetSittingEpisode(&rec, now: now, nowTs: nowTs, reason: "away_seal")
                appendTimeline(&rec, now: now, kind: "break_done", detail: "忙完离座自动封存回血")

                rec.breaks.append(BreakRecord(
                    ts: nowTs - Int64(round(rawRollback)),
                    hour: hour,
                    kind: "full",
                    quality: "away_seal",
                    durationSec: Int(round(rawRollback)),
                    handsOffRatio: 1.0,
                    workedMinBefore: workedMin,
                    frontAppBundleId: sensor.frontAppBundleId,
                    frontAppName: sensor.frontAppName,
                    sittingMinBefore: sitMin,
                    settleDelaySec: 0,
                    awaySec: totalAwaySoFar
                ))
                if rec.breaks.count > 80 {
                    rec.breaks.removeFirst(rec.breaks.count - 80)
                }
            }

            // Finalize Break Quality when leaving 'resting'
            if prevPhase == "resting" && (phase != "resting" || isPreview) && trackingBreak {
                finalizeTrackedBreak(&rec, now: now, nowTs: nowTs, hour: hour, prevSnapshot: prevSnapshot, nextSnapshot: nextSnapshot, events: events)
            }

            // 4. Waiting Activity (>=15m idle away; do not falsely split sitting episode right after an in-chair break when minIdle < 900s)
            if phase == "waiting_activity" && !sensor.isMeetingActive {
                if minIdle >= 900 {
                    if !wasAwayWaiting && prevPhase == "working" {
                        wasAwayWaiting = true
                        appendTimeline(&rec, now: now, kind: "away_reset", detail: "离座超 15m · 自动清零重算")
                    }
                    flushCognitiveWindowIfReady(&rec, now: now, nowTs: nowTs, forceClose: true, walkedAway: true)
                    resetWristBurst(&rec, now: now, nowTs: nowTs)
                    resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                    resetSittingEpisode(&rec, now: now, nowTs: nowTs, reason: "idle_15m")
                    rec.hourly[hour].awayLockedSec += dt
                }
                return
            }
            wasAwayWaiting = false

            // 5. Active Desk Presence (Working / Pre-Alert / Typing Deferral / Meeting)
            if phase == "working" || phase == "pre_alert" || phase == "typing_deferral" {
                currentMiddayAwaySec = 0
                if activeSealBreakStartTs > 0 && minIdle < 20.0 {
                    if let lastIdx = rec.breaks.indices.last, rec.breaks[lastIdx].quality == "away_seal" {
                        let fullAway = Int(max(Int64(rec.breaks[lastIdx].durationSec), nowTs - activeSealBreakStartTs))
                        if fullAway <= 4 * 3600 {
                            rec.breaks[lastIdx].awaySec = fullAway
                        }
                    }
                    activeSealBreakStartTs = 0
                }
                if rec.firstActiveTs == 0 && minIdle < 15 {
                    rec.firstActiveTs = nowTs
                }
                if minIdle < 60 || sensor.isMeetingActive {
                    rec.lastActiveTs = nowTs
                }

                // Sitting Episode & Streak progression
                if minIdle < 900 || sensor.isMeetingActive {
                    if sitEpStartTs == 0 {
                        sitEpStartTs = nowTs
                        sitEpStartHHMM = hhmmFormatter.string(from: now)
                    }
                    if minIdle < 20.0 || sensor.isMeetingActive {
                        lastConfirmedAtDeskTs = nowTs
                        lastConfirmedAtDeskHHMM = hhmmFormatter.string(from: now)
                        unconfirmedIdleSec = 0
                        if sitEpPendingGazeSec > 0 && !sitEpPendingGazeBundle.isEmpty {
                            var cur = sitEpApps[sitEpPendingGazeBundle] ?? (
                                bundleId: sitEpPendingGazeBundle,
                                name: sitEpPendingGazeName,
                                active: 0,
                                gaze: 0,
                                meet: 0
                            )
                            cur.gaze += sitEpPendingGazeSec
                            sitEpApps[sitEpPendingGazeBundle] = cur
                            sitEpPendingGazeSec = 0
                            sitEpPendingGazeBundle = ""
                            sitEpPendingGazeName = ""
                        }
                    } else {
                        unconfirmedIdleSec += dt
                        if idlePaused && !sensor.isMeetingActive && isValidApp {
                            sitEpPendingGazeSec += dt
                            sitEpPendingGazeBundle = sensor.frontAppBundleId
                            sitEpPendingGazeName = sensor.frontAppName
                        }
                    }
                    currentSittingStreakSec += dt
                    let confirmedSittingSec = max(0.0, currentSittingStreakSec - unconfirmedIdleSec)
                    if confirmedSittingSec > rec.longestSittingStreakSec {
                        rec.longestSittingStreakSec = confirmedSittingSec
                        rec.longestSittingPeakHour = hour
                    }
                    if isValidApp && (minIdle < 180.0 || sensor.isMeetingActive) {
                        var cur = sitEpApps[sensor.frontAppBundleId] ?? (bundleId: sensor.frontAppBundleId, name: sensor.frontAppName, active: 0, gaze: 0, meet: 0)
                        cur.name = sensor.frontAppName
                        if sensor.isMeetingActive { cur.meet += dt }
                        else { cur.active += dt }
                        sitEpApps[sensor.frontAppBundleId] = cur
                    }
                    if currentSittingStreakSec >= 180.0 {
                        upsertSittingEpisode(&rec, now: now, nowTs: nowTs, endReason: "ongoing")
                    }
                }

                // Optional AirPods Cervical Head Posture ingestion
                if lab.headConnected && lab.headCalibrated {
                    rec.hourly[hour].headTrackedSec = (rec.hourly[hour].headTrackedSec ?? 0) + dt
                    if lab.downwardPitchDeg > (rec.hourly[hour].maxHeadDropDeg ?? 0) {
                        rec.hourly[hour].maxHeadDropDeg = lab.downwardPitchDeg
                    }
                    if lab.sideTiltDeg >= 20.0 {
                        rec.hourly[hour].headTiltSec = (rec.hourly[hour].headTiltSec ?? 0) + dt
                    }
                    if lab.downwardPitchDeg >= 18.0 {
                        rec.hourly[hour].headSlouchSec = (rec.hourly[hour].headSlouchSec ?? 0) + dt
                        if slouchStartTs == 0 {
                            slouchStartTs = nowTs
                            slouchStartHHMM = hhmmFormatter.string(from: now)
                            slouchFrontApp = sensor.frontAppName
                        }
                        slouchSec += dt
                        slouchDegWeightedSum += lab.downwardPitchDeg * dt
                        if lab.downwardPitchDeg > slouchPeakDeg {
                            slouchPeakDeg = lab.downwardPitchDeg
                        }
                        if isValidApp { slouchFrontApp = sensor.frontAppName }
                        if slouchSec >= 90.0 {
                            let avgDeg = ((slouchDegWeightedSum / max(1.0, slouchSec)) * 10).rounded() / 10
                            var list = rec.neckSlouchEpisodes ?? []
                            let ep = NeckSlouchEpisode(
                                startTs: slouchStartTs,
                                endTs: nowTs,
                                startHHMM: slouchStartHHMM,
                                endHHMM: hhmmFormatter.string(from: now),
                                durationSec: Int(round(slouchSec)),
                                avgDropDeg: avgDeg,
                                peakDropDeg: (slouchPeakDeg * 10).rounded() / 10,
                                frontAppName: slouchFrontApp
                            )
                            if let idx = list.firstIndex(where: { $0.startTs == slouchStartTs }) {
                                list[idx] = ep
                            } else {
                                list.append(ep)
                                if list.count > 14 { list.removeFirst(list.count - 14) }
                            }
                            rec.neckSlouchEpisodes = list
                        }
                    } else {
                        resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                    }
                } else {
                    resetNeckSlouch(&rec, now: now, nowTs: nowTs)
                }

                // Meeting & Audio Headset load
                if sensor.isMeetingActive {
                    wasInMeeting = true
                    rec.hourly[hour].meetingSec += dt
                    if sensor.isMicActive { rec.hourly[hour].micSec += dt }
                    if sensor.isCameraActive { rec.hourly[hour].cameraSec += dt }
                    currentMeetingStreakSec += dt
                    if currentMeetingStreakSec > rec.longestMeetingStreakSec {
                        rec.longestMeetingStreakSec = currentMeetingStreakSec
                    }
                } else if wasInMeeting {
                    wasInMeeting = false
                    if currentMeetingStreakSec >= 10 * 60 {
                        let mins = Int(round(currentMeetingStreakSec / 60.0))
                        appendTimeline(&rec, now: now, kind: "meeting_end", detail: "结束 \(mins)m 通话/会议")
                    }
                    currentMeetingStreakSec = 0
                }

                if sensor.isBluetoothAudioActive {
                    rec.hourly[hour].btAudioSec += dt
                    currentBtAudioStreakSec += dt
                    if currentBtAudioStreakSec > rec.longestBtAudioStreakSec {
                        rec.longestBtAudioStreakSec = currentBtAudioStreakSec
                    }
                } else if !sensor.isSpeakerActive {
                    currentBtAudioStreakSec = 0
                }

                // Rolling Cognitive Focus Window: ONLY count confirmed desk engagement!
                // Quiet gaze (`idlePaused`) is held in `cogWinPendingIdleGazeSec` and ONLY committed once the user
                // touches keyboard/mouse again (proving they stayed at the desk thinking rather than walking away).
                if minIdle < 90.0 || sensor.isMeetingActive {
                    if cogWinStartTs == 0 {
                        let backdateSec = Int64(round(cogWinPendingIdleGazeSec))
                        cogWinStartTs = nowTs - backdateSec
                        cogWinStartHHMM = hhmmFormatter.string(from: Date(timeIntervalSince1970: TimeInterval(cogWinStartTs)))
                    }
                    if cogWinPendingIdleGazeSec > 0 {
                        cogWinSec += cogWinPendingIdleGazeSec
                        cogWinGazeSec += cogWinPendingIdleGazeSec
                        if !cogWinPendingIdleApp.isEmpty {
                            cogWinApps[cogWinPendingIdleApp, default: 0] += cogWinPendingIdleGazeSec
                        }
                        cogWinPendingIdleGazeSec = 0
                        cogWinPendingIdleApp = ""
                    }
                    cogWinSec += dt
                    if isValidApp {
                        cogWinApps[sensor.frontAppName, default: 0] += dt
                    }
                }

                // Active Input vs Passive Screen Gaze (3~15m)
                if idlePaused && !sensor.isMeetingActive {
                    if !wasIdleFrozen {
                        wasIdleFrozen = true
                        appendTimeline(&rec, now: now, kind: "idle_freeze", detail: "静看思考留白")
                    }
                    rec.hourly[hour].passiveGazeSec += dt
                    cogWinPendingIdleGazeSec += dt
                    if isValidApp && cogWinPendingIdleApp.isEmpty {
                        cogWinPendingIdleApp = sensor.frontAppName
                    }
                    resetWristBurst(&rec, now: now, nowTs: nowTs)
                    if !sensor.frontAppBundleId.isEmpty {
                        var st = rec.apps[sensor.frontAppBundleId] ?? AppStat(bundleId: sensor.frontAppBundleId, name: sensor.frontAppName)
                        st.name = sensor.frontAppName
                        st.gazeSec += dt
                        currentAppSittingSec += dt
                        let confirmedAppSec = max(0.0, currentAppSittingSec - unconfirmedIdleSec)
                        if confirmedAppSec > st.longestSittingSec { st.longestSittingSec = confirmedAppSec }
                        rec.apps[sensor.frontAppBundleId] = st
                    }
                } else {
                    wasIdleFrozen = false
                    if minIdle < 180 {
                        rec.hourly[hour].activeInputSec += dt
                        rec.hourly[hour].mouseTravelPx += sensor.mouseDeltaPx

                        // Laptop vs External Keyboard posture
                        if sensor.isPureLaptopPosture {
                            rec.laptopPostureSec = (rec.laptopPostureSec ?? 0) + dt
                        } else if sensor.hasExternalKeyboard {
                            rec.externalKbSec = (rec.externalKbSec ?? 0) + dt
                        }

                        // Sanitized Browser Site accumulation (Optional Accessibility Lab)
                        if let siteLabel = lab.browserSiteLabel {
                            var sites = rec.browserSites ?? [:]
                            sites[siteLabel, default: 0] += dt
                            rec.browserSites = sites
                        }

                        let keyRecent = sensor.secondsSinceLastKey < 5.0
                        let dragRecent = sensor.secondsSinceLastDrag < 1.2
                        if keyRecent {
                            rec.hourly[hour].keyActiveSec += dt
                            wasInTypingBurst = true
                        }
                        if modEdge { rec.hourly[hour].modChordHits += 1 }
                        if clickEdge { rec.hourly[hour].mouseClickHits += 1 }
                        if dragRecent { rec.hourly[hour].mouseDragSec += dt }
                        if sensor.secondsSinceLastScroll < 1.2 { rec.hourly[hour].scrollSec += dt }

                        // Natural micro-pause (12s ~ 90s) vs unbroken wrist duty-cycle burst!
                        if minIdle >= 12.0 {
                            if wasInTypingBurst && !wasMicroPaused && minIdle <= 90.0 {
                                rec.hourly[hour].microPauseCount += 1
                                cogWinPauses += 1
                                wasMicroPaused = true
                            }
                            resetWristBurst(&rec, now: now, nowTs: nowTs)
                        } else {
                            wasMicroPaused = false
                            if wbStartTs == 0 {
                                wbStartTs = nowTs
                                wbStartHHMM = hhmmFormatter.string(from: now)
                            }
                            currentUnbrokenInputSec += dt
                            if keyRecent { wbKeySec += dt }
                            if modEdge { wbModHits += 1 }
                            if dragRecent { wbDragSec += dt }
                            if isValidApp {
                                wbApps[sensor.frontAppName, default: 0] += dt
                            }
                            if currentUnbrokenInputSec > rec.longestUnbrokenInputSec {
                                rec.longestUnbrokenInputSec = currentUnbrokenInputSec
                            }
                            if currentUnbrokenInputSec >= 120.0 {
                                upsertWristBurstEpisode(&rec, now: now, nowTs: nowTs)
                            }
                        }

                        if hour > 21 || (hour == 21 && minute >= 30) || hour < 5 {
                            rec.lateNightActiveSec += dt
                            if sensor.cursorScreenBuiltin, let b = sensor.builtinBrightness, b >= 0.75 {
                                rec.lateNightHighBrightSec = (rec.lateNightHighBrightSec ?? 0) + dt
                            }
                        }

                        if !sensor.frontAppBundleId.isEmpty {
                            var st = rec.apps[sensor.frontAppBundleId] ?? AppStat(bundleId: sensor.frontAppBundleId, name: sensor.frontAppName)
                            st.name = sensor.frontAppName
                            if sensor.isMeetingActive {
                                st.meetingSec += dt
                            } else {
                                st.activeSec += dt
                            }
                            if dragRecent {
                                st.dragSec = (st.dragSec ?? 0) + dt
                            }
                            currentAppSittingSec += dt
                            if currentAppSittingSec > st.longestSittingSec { st.longestSittingSec = currentAppSittingSec }
                            rec.apps[sensor.frontAppBundleId] = st
                        }

                        // Multi-screen cursor residence & cross-screen transitions
                        if !sensor.cursorScreenId.isEmpty {
                            if !lastObservedScreenId.isEmpty && lastObservedScreenId != sensor.cursorScreenId {
                                rec.hourly[hour].screenSwitches = (rec.hourly[hour].screenSwitches ?? 0) + 1
                            }
                            lastObservedScreenId = sensor.cursorScreenId

                            var sc = rec.screens[sensor.cursorScreenId] ?? ScreenStat(
                                id: sensor.cursorScreenId,
                                name: sensor.cursorScreenName,
                                isBuiltin: sensor.cursorScreenBuiltin,
                                isPrimary: sensor.cursorScreenPrimary,
                                relativeRole: sensor.cursorScreenRole
                            )
                            sc.name = sensor.cursorScreenName
                            if sensor.cursorScreenRole != "clamshell_external" || sc.relativeRole.isEmpty {
                                sc.isPrimary = sensor.cursorScreenPrimary
                                sc.relativeRole = sensor.cursorScreenRole
                                sc.relX = sensor.cursorScreenRelRect.x
                                sc.relY = sensor.cursorScreenRelRect.y
                                sc.relW = sensor.cursorScreenRelRect.w
                                sc.relH = sensor.cursorScreenRelRect.h
                            }
                            sc.isPortrait = sensor.cursorScreenPortrait
                            sc.cursorSec += dt
                            rec.screens[sensor.cursorScreenId] = sc
                        }

                        flushCognitiveWindowIfReady(&rec, now: now, nowTs: nowTs, forceClose: false)
                    }
                }
            }
        }

        if ProcessInfo.processInfo.systemUptime - lastSaveUptime >= 60.0 {
            flushNow()
        }
    }

    // MARK: - Insights Payload & Weekend Companion Postcard Trigger

    private func isoWeekKey(for date: Date) -> String {
        var cal = Calendar(identifier: .iso8601)
        cal.timeZone = .current
        let year = cal.component(.yearForWeekOfYear, from: date)
        let week = cal.component(.weekOfYear, from: date)
        return String(format: "%04d-W%02d", year, week)
    }

    private func recentDayKeys(days count: Int, endingAt now: Date = Date()) -> [String] {
        let cal = Calendar.current
        var keys: [String] = []
        for offset in stride(from: count - 1, through: 0, by: -1) {
            if let d = cal.date(byAdding: .day, value: -offset, to: now) {
                keys.append(dayKeyFormatter.string(from: d))
            }
        }
        return keys
    }

    private func formatMinutesCN(_ mins: Int) -> String {
        if mins < 60 {
            return "\(max(1, mins)) 分钟"
        }
        let h = mins / 60
        let m = mins % 60
        return m > 0 ? "\(h) 小时 \(m) 分" : "\(h) 小时"
    }

    private func iconDataURL(forBundleId bundleId: String) -> String? {
        if Self.ignoredBundleIds.contains(bundleId) || bundleId.isEmpty {
            return nil
        }
        if let cached = appIconCache[bundleId] {
            return cached.isEmpty ? nil : cached
        }
        guard let appURL = NSWorkspace.shared.urlForApplication(withBundleIdentifier: bundleId) else {
            appIconCache[bundleId] = ""
            return nil
        }
        let icon = NSWorkspace.shared.icon(forFile: appURL.path)
        let px = 48
        guard let rep = NSBitmapImageRep(
            bitmapDataPlanes: nil,
            pixelsWide: px,
            pixelsHigh: px,
            bitsPerSample: 8,
            samplesPerPixel: 4,
            hasAlpha: true,
            isPlanar: false,
            colorSpaceName: .calibratedRGB,
            bytesPerRow: 0,
            bitsPerPixel: 0
        ) else {
            appIconCache[bundleId] = ""
            return nil
        }
        rep.size = NSSize(width: px, height: px)
        NSGraphicsContext.saveGraphicsState()
        if let ctx = NSGraphicsContext(bitmapImageRep: rep) {
            NSGraphicsContext.current = ctx
            ctx.imageInterpolation = .high
            icon.draw(in: NSRect(x: 0, y: 0, width: px, height: px), from: .zero, operation: .copy, fraction: 1.0)
        }
        NSGraphicsContext.restoreGraphicsState()
        guard let png = rep.representation(using: .png, properties: [:]) else {
            appIconCache[bundleId] = ""
            return nil
        }
        let dataURL = "data:image/png;base64," + png.base64EncodedString()
        appIconCache[bundleId] = dataURL
        return dataURL
    }

    func buildWeeklyPostcardPayload(snapshot: [String: Any], isPreview: Bool) -> [String: Any] {
        let now = Date()
        let keys7 = recentDayKeys(days: 7, endingAt: now)
        let settings = snapshot["settings"] as? [String: Any] ?? [:]
        let theme = settings["theme"] as? String ?? "geometric"
        let rawNature = settings["natureStyle"] as? String ?? "auto"
        let natureStyle = rawNature == "auto" ? (snapshot["activeNatureStyle"] as? String ?? "sunlight") : rawNature

        var totalDeskSec: Double = 0
        var totalGazeSec: Double = 0
        var maxSittingSec: Double = 0
        var genuineBreaks = 0
        var awaySeals = 0
        var appTotals: [String: (name: String, sec: Double)] = [:]

        for k in keys7 {
            guard let rec = store.days[k] else { continue }
            if rec.longestSittingStreakSec > maxSittingSec {
                maxSittingSec = rec.longestSittingStreakSec
            }
            for h in rec.hourly {
                totalDeskSec += h.activeInputSec + h.passiveGazeSec + h.meetingSec
                totalGazeSec += h.passiveGazeSec
            }
            for b in rec.breaks {
                if b.quality == "away_seal" {
                    awaySeals += 1
                    genuineBreaks += 1
                } else if b.quality == "hands_off" || (b.quality == "restless" && b.handsOffRatio >= 0.72) {
                    genuineBreaks += 1
                }
            }
            for (bid, st) in rec.apps where !Self.ignoredBundleIds.contains(bid) {
                let s = st.activeSec + st.gazeSec + st.meetingSec
                let prev = appTotals[bid]
                appTotals[bid] = (name: st.name, sec: (prev?.sec ?? 0) + s)
            }
        }

        let topAppName = appTotals.values.max(by: { $0.sec < $1.sec })?.name ?? ""
        let maxSittingMin = Int(round(maxSittingSec / 60.0))
        let totalDeskMin = Int(round(totalDeskSec / 60.0))
        let totalGazeMin = Int(round(totalGazeSec / 60.0))

        let headline: String
        let subline: String
        if maxSittingMin >= 45 {
            headline = "这周最投入的一段连坐了 \(maxSittingMin) 分钟"
            if !topAppName.isEmpty {
                subline = "多在「\(topAppName)」里忘我 · 共松手回血 \(genuineBreaks) 次"
            } else {
                subline = "共松手回血 \(genuineBreaks) 次 · 拆开看看这周的身体节律"
            }
        } else if totalGazeMin >= 20 {
            headline = "这周静看屏幕思考了 \(formatMinutesCN(totalGazeMin))"
            subline = "桌前共陪伴 \(formatMinutesCN(totalDeskMin)) · 起身与松手回血 \(genuineBreaks) 次"
        } else if genuineBreaks >= 2 {
            headline = "这周已陪你松手回血 \(genuineBreaks) 次（离座 \(awaySeals) 次）"
            subline = !topAppName.isEmpty
                ? "常驻「\(topAppName)」等应用共 \(formatMinutesCN(totalDeskMin))"
                : "桌前累计陪伴 \(formatMinutesCN(totalDeskMin)) · 翻翻身体节律吧"
        } else {
            headline = "这周已安静陪伴桌前 \(formatMinutesCN(max(1, totalDeskMin)))"
            subline = "周末小精灵捎来一封节律小信笺，有空再翻阅就好"
        }

        return [
            "weekKey": isoWeekKey(for: now),
            "kicker": isPreview ? "周末节律小信笺 · 彩蛋预览" : "周末节律小信笺",
            "headline": headline,
            "subline": subline,
            "theme": theme,
            "natureStyle": natureStyle,
            "isPreview": isPreview
        ]
    }

    func checkShouldTriggerWeeklyPostcard(sensor: SensorReading, snapshot: [String: Any]) -> String? {
        let phase = snapshot["phase"] as? String ?? "working"
        let avoiding = snapshot["avoiding"] as? Bool ?? false
        let dnd = snapshot["dndActive"] as? Bool ?? false
        let idlePaused = snapshot["idlePaused"] as? Bool ?? false
        let workElapsed = snapshot["workElapsedSec"] as? Double ?? 0
        let minIdle = min(sensor.secondsSinceLastKey, sensor.secondsSinceLastMouse)

        guard phase == "working",
              !avoiding,
              !dnd,
              !idlePaused,
              !sensor.isLockedOrAsleep,
              !sensor.isMeetingActive,
              minIdle < 25.0,
              workElapsed >= 90.0 else {
            return nil
        }

        let now = Date()
        let cal = Calendar.current
        let weekday = cal.component(.weekday, from: now)
        let hour = cal.component(.hour, from: now)
        let minute = cal.component(.minute, from: now)

        let isWeekendWindow: Bool
        if weekday == 6 {
            isWeekendWindow = (hour > 16 || (hour == 16 && minute >= 30)) && hour < 22
        } else if weekday == 7 || weekday == 1 {
            isWeekendWindow = hour >= 10 && hour < 22
        } else {
            isWeekendWindow = false
        }
        guard isWeekendWindow else { return nil }

        let wk = isoWeekKey(for: now)
        if store.lastWeeklyDigestKey == wk {
            return nil
        }

        var weeklyDeskSec: Double = 0
        for k in recentDayKeys(days: 7, endingAt: now) {
            if let rec = store.days[k] {
                for h in rec.hourly {
                    weeklyDeskSec += h.activeInputSec + h.passiveGazeSec + h.meetingSec
                }
            }
        }
        guard weeklyDeskSec >= 25.0 * 60.0 else { return nil }

        store.lastWeeklyDigestKey = wk
        dirty = true
        flushNow()

        let dict = buildWeeklyPostcardPayload(snapshot: snapshot, isPreview: false)
        if let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
           let str = String(data: data, encoding: .utf8) {
            return str
        }
        return nil
    }

    func exportPostcardPreviewJSON(snapshot: [String: Any]) -> String {
        let dict = buildWeeklyPostcardPayload(snapshot: snapshot, isPreview: true)
        if let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
           let str = String(data: data, encoding: .utf8) {
            return str
        }
        return "{}"
    }

    func exportInsightsJSON(snapshot: [String: Any], sensor: SensorReading?, lab: LabSample) -> String {
        flushNow()
        let now = Date()
        let todayKey = dayKeyFormatter.string(from: now)
        var dayKeySet = Set(store.days.keys.filter { $0 <= todayKey })
        for k in recentDayKeys(days: 7, endingAt: now) {
            dayKeySet.insert(k)
        }
        let sortedDayKeys = dayKeySet.sorted()

        var records: [DailyRecord] = []
        var appScore: [String: Double] = [:]

        for k in sortedDayKeys {
            let rec = store.days[k] ?? DailyRecord(dayKey: k)
            records.append(rec)
            for (bid, st) in rec.apps where !Self.ignoredBundleIds.contains(bid) {
                appScore[bid, default: 0] += st.activeSec + st.gazeSec + st.meetingSec
            }
        }

        let topBundleIds = appScore.sorted { $0.value > $1.value }.prefix(28).map(\.key)
        var icons: [String: String] = [:]
        for bid in topBundleIds {
            if let url = iconDataURL(forBundleId: bid) {
                icons[bid] = url
            }
        }

        guard let daysData = try? JSONEncoder().encode(records),
              let daysObj = try? JSONSerialization.jsonObject(with: daysData, options: []) else {
            return "{}"
        }

        var labDict: [String: Any] = [
            "headPostureEnabled": lab.headPostureEnabled,
            "headAuthStatus": lab.headAuthStatus,
            "headConnected": lab.headConnected,
            "headCalibrated": lab.headCalibrated,
            "downwardPitchDeg": lab.downwardPitchDeg,
            "sideTiltDeg": lab.sideTiltDeg,
            "accessibilityEnabled": lab.accessibilityEnabled,
            "accessibilityTrusted": lab.accessibilityTrusted,
            "hasExternalKeyboard": sensor?.hasExternalKeyboard ?? false,
            "isPureLaptopPosture": sensor?.isPureLaptopPosture ?? false
        ]
        if let b = sensor?.builtinBrightness {
            labDict["builtinBrightness"] = b
        }

        let payload: [String: Any] = [
            "todayKey": todayKey,
            "days": daysObj,
            "appIcons": icons,
            "ignoredBundleIds": Array(Self.ignoredBundleIds),
            "settings": snapshot["settings"] ?? [:],
            "activeNatureStyle": snapshot["activeNatureStyle"] ?? "sunlight",
            "labStatus": labDict,
            "postcardDigest": buildWeeklyPostcardPayload(snapshot: snapshot, isPreview: false)
        ]

        if let outData = try? JSONSerialization.data(withJSONObject: payload, options: []),
           let outStr = String(data: outData, encoding: .utf8) {
            return outStr
        }
        return "{}"
    }
}
