using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Linq;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class TelemetryRecorder
    {
        public sealed class HourlyBucket
        {
            [JsonProperty("activeInputSec")] public double ActiveInputSec { get; set; }
            [JsonProperty("keyActiveSec")] public double KeyActiveSec { get; set; }
            [JsonProperty("modChordHits")] public int ModChordHits { get; set; }
            [JsonProperty("mouseClickHits")] public int MouseClickHits { get; set; }
            [JsonProperty("mouseDragSec")] public double MouseDragSec { get; set; }
            [JsonProperty("scrollSec")] public double ScrollSec { get; set; }
            [JsonProperty("mouseTravelPx")] public double MouseTravelPx { get; set; }
            [JsonProperty("passiveGazeSec")] public double PassiveGazeSec { get; set; }
            [JsonProperty("meetingSec")] public double MeetingSec { get; set; }
            [JsonProperty("micSec")] public double MicSec { get; set; }
            [JsonProperty("cameraSec")] public double CameraSec { get; set; }
            [JsonProperty("btAudioSec")] public double BtAudioSec { get; set; }
            [JsonProperty("restSec")] public double RestSec { get; set; }
            [JsonProperty("awayLockedSec")] public double AwayLockedSec { get; set; }
            [JsonProperty("appSwitchCount")] public int AppSwitchCount { get; set; }
            [JsonProperty("microPauseCount")] public int MicroPauseCount { get; set; }
            [JsonProperty("screenSwitches")] public int? ScreenSwitches { get; set; }
        }

        public sealed class AppStat
        {
            [JsonProperty("bundleId")] public string BundleId { get; set; }
            [JsonProperty("name")] public string Name { get; set; }
            [JsonProperty("exePath")] public string ExePath { get; set; }
            [JsonProperty("activeSec")] public double ActiveSec { get; set; }
            [JsonProperty("gazeSec")] public double GazeSec { get; set; }
            [JsonProperty("meetingSec")] public double MeetingSec { get; set; }
            [JsonProperty("longestSittingSec")] public double LongestSittingSec { get; set; }
            [JsonProperty("snoozeCount")] public int SnoozeCount { get; set; }
            [JsonProperty("skipCount")] public int SkipCount { get; set; }
            [JsonProperty("dragSec")] public double? DragSec { get; set; }
        }

        public sealed class ScreenStat
        {
            [JsonProperty("id")] public string Id { get; set; }
            [JsonProperty("name")] public string Name { get; set; }
            [JsonProperty("isBuiltin")] public bool IsBuiltin { get; set; }
            [JsonProperty("isPrimary")] public bool IsPrimary { get; set; }
            [JsonProperty("relativeRole")] public string RelativeRole { get; set; }
            [JsonProperty("cursorSec")] public double CursorSec { get; set; }
            [JsonProperty("isPortrait")] public bool? IsPortrait { get; set; }
            [JsonProperty("relX")] public double? RelX { get; set; }
            [JsonProperty("relY")] public double? RelY { get; set; }
            [JsonProperty("relW")] public double? RelW { get; set; }
            [JsonProperty("relH")] public double? RelH { get; set; }
        }

        public sealed class BreakRecord
        {
            [JsonProperty("ts")] public long Ts { get; set; }
            [JsonProperty("hour")] public int Hour { get; set; }
            [JsonProperty("kind")] public string Kind { get; set; }
            [JsonProperty("quality")] public string Quality { get; set; }
            [JsonProperty("durationSec")] public int DurationSec { get; set; }
            [JsonProperty("handsOffRatio")] public double HandsOffRatio { get; set; }
            [JsonProperty("workedMinBefore")] public int WorkedMinBefore { get; set; }
            [JsonProperty("frontAppBundleId")] public string FrontAppBundleId { get; set; }
            [JsonProperty("frontAppName")] public string FrontAppName { get; set; }
            [JsonProperty("sittingMinBefore")] public int? SittingMinBefore { get; set; }
            [JsonProperty("settleDelaySec")] public int? SettleDelaySec { get; set; }
            [JsonProperty("awaySec")] public int? AwaySec { get; set; }
        }

        public sealed class EpisodeAppSlice
        {
            [JsonProperty("name")] public string Name { get; set; }
            [JsonProperty("sec")] public int Sec { get; set; }
            [JsonProperty("mode")] public string Mode { get; set; }
            [JsonProperty("bundleId")] public string BundleId { get; set; }
        }

        public sealed class SittingEpisode
        {
            [JsonProperty("startTs")] public long StartTs { get; set; }
            [JsonProperty("endTs")] public long EndTs { get; set; }
            [JsonProperty("startHHMM")] public string StartHHMM { get; set; }
            [JsonProperty("endHHMM")] public string EndHHMM { get; set; }
            [JsonProperty("durationSec")] public int DurationSec { get; set; }
            [JsonProperty("inPlaceBreaks")] public int InPlaceBreaks { get; set; }
            [JsonProperty("snoozes")] public int Snoozes { get; set; }
            [JsonProperty("endReason")] public string EndReason { get; set; }
            [JsonProperty("topApps")] public List<EpisodeAppSlice> TopApps { get; set; } = new List<EpisodeAppSlice>();
        }

        public sealed class WristBurstEpisode
        {
            [JsonProperty("startTs")] public long StartTs { get; set; }
            [JsonProperty("endTs")] public long EndTs { get; set; }
            [JsonProperty("startHHMM")] public string StartHHMM { get; set; }
            [JsonProperty("endHHMM")] public string EndHHMM { get; set; }
            [JsonProperty("durationSec")] public int DurationSec { get; set; }
            [JsonProperty("primaryApp")] public string PrimaryApp { get; set; }
            [JsonProperty("keyRatio")] public double KeyRatio { get; set; }
            [JsonProperty("modChordHits")] public int ModChordHits { get; set; }
            [JsonProperty("dragSec")] public int DragSec { get; set; }
        }

        public sealed class FocusEpisode
        {
            [JsonProperty("startTs")] public long StartTs { get; set; }
            [JsonProperty("endTs")] public long EndTs { get; set; }
            [JsonProperty("startHHMM")] public string StartHHMM { get; set; }
            [JsonProperty("endHHMM")] public string EndHHMM { get; set; }
            [JsonProperty("durationSec")] public int DurationSec { get; set; }
            [JsonProperty("kind")] public string Kind { get; set; }
            [JsonProperty("appsSummary")] public string AppsSummary { get; set; }
            [JsonProperty("switchCount")] public int SwitchCount { get; set; }
            [JsonProperty("microPauses")] public int MicroPauses { get; set; }
            [JsonProperty("gazeSec")] public int GazeSec { get; set; }
        }

        public sealed class TimelineEvent
        {
            [JsonProperty("ts")] public long Ts { get; set; }
            [JsonProperty("timeHHMM")] public string TimeHHMM { get; set; }
            [JsonProperty("kind")] public string Kind { get; set; }
            [JsonProperty("detail")] public string Detail { get; set; }
        }

        public sealed class DailyRecord
        {
            [JsonProperty("dayKey")] public string DayKey { get; set; }
            [JsonProperty("firstActiveTs")] public long FirstActiveTs { get; set; }
            [JsonProperty("lastActiveTs")] public long LastActiveTs { get; set; }
            [JsonProperty("longestSittingStreakSec")] public double LongestSittingStreakSec { get; set; }
            [JsonProperty("longestSittingPeakHour")] public int LongestSittingPeakHour { get; set; } = -1;
            [JsonProperty("longestUnbrokenInputSec")] public double LongestUnbrokenInputSec { get; set; }
            [JsonProperty("longestBtAudioStreakSec")] public double LongestBtAudioStreakSec { get; set; }
            [JsonProperty("longestMeetingStreakSec")] public double LongestMeetingStreakSec { get; set; }
            [JsonProperty("longestMiddayAwaySec")] public double LongestMiddayAwaySec { get; set; }
            [JsonProperty("lateNightActiveSec")] public double LateNightActiveSec { get; set; }
            [JsonProperty("displayTopology")] public string DisplayTopology { get; set; } = "single";
            [JsonProperty("hourly")] public List<HourlyBucket> Hourly { get; set; }
            [JsonProperty("apps")] public Dictionary<string, AppStat> Apps { get; set; } = new Dictionary<string, AppStat>();
            [JsonProperty("screens")] public Dictionary<string, ScreenStat> Screens { get; set; } = new Dictionary<string, ScreenStat>();
            [JsonProperty("breaks")] public List<BreakRecord> Breaks { get; set; } = new List<BreakRecord>();
            [JsonProperty("timeline")] public List<TimelineEvent> Timeline { get; set; } = new List<TimelineEvent>();
            [JsonProperty("sittingEpisodes")] public List<SittingEpisode> SittingEpisodes { get; set; }
            [JsonProperty("wristEpisodes")] public List<WristBurstEpisode> WristEpisodes { get; set; }
            [JsonProperty("focusEpisodes")] public List<FocusEpisode> FocusEpisodes { get; set; }
            [JsonProperty("laptopPostureSec")] public double? LaptopPostureSec { get; set; }
            [JsonProperty("externalKbSec")] public double? ExternalKbSec { get; set; }

            public DailyRecord()
            {
                Hourly = Enumerable.Range(0, 24).Select(_ => new HourlyBucket()).ToList();
            }
        }

        private sealed class StoreFile
        {
            [JsonProperty("version")] public int Version { get; set; } = 1;
            [JsonProperty("lastWeeklyDigestKey")] public string LastWeeklyDigestKey { get; set; }
            [JsonProperty("days")] public Dictionary<string, DailyRecord> Days { get; set; } = new Dictionary<string, DailyRecord>();
        }

        private readonly string _storePath;
        private readonly Stopwatch _saveClock = Stopwatch.StartNew();
        private StoreFile _store = new StoreFile();
        private bool _dirty;
        private double _lastSaveSec;

        private double _currentSittingStreakSec;
        private double _currentAppSittingSec;
        private double _currentUnbrokenInputSec;
        private double _currentMeetingStreakSec;
        private double _currentMiddayAwaySec;
        private bool _wasInTypingBurst;
        private bool _wasMicroPaused;
        private bool _wasIdleFrozen;
        private bool _wasLocked;
        private bool _wasAwayWaiting;
        private bool _wasInMeeting;
        private double _lockedStartedSec;

        private long _sitEpStartTs;
        private string _sitEpStartHHMM = "";
        private int _sitEpInPlaceBreaks;
        private int _sitEpSnoozes;
        private readonly Dictionary<string, (string BundleId, string Name, double Active, double Gaze, double Meet)> _sitEpApps =
            new Dictionary<string, (string, string, double, double, double)>();
        private double _sitEpPendingGazeSec;
        private string _sitEpPendingGazeBundle = "";
        private string _sitEpPendingGazeName = "";
        private long _lastConfirmedAtDeskTs;
        private string _lastConfirmedAtDeskHHMM = "";
        private double _unconfirmedIdleSec;

        private bool _trackingBreak;
        private string _breakKind = "full";
        private string _breakTriggerSource = "scheduled";
        private double _breakTotalSec;
        private double _breakHandsOffSec;
        private double _breakSettleDelaySec;
        private bool _breakHasSettled;
        private int _breakWorkedMinBefore;
        private int _breakSittingMinBefore;
        private string _breakFrontBundle = "";
        private string _breakFrontName = "";
        private long _activeSealBreakStartTs;

        private long _wbStartTs;
        private string _wbStartHHMM = "";
        private double _wbKeySec;
        private int _wbModHits;
        private double _wbDragSec;
        private readonly Dictionary<string, double> _wbApps = new Dictionary<string, double>();

        private long _cogWinStartTs;
        private string _cogWinStartHHMM = "";
        private double _cogWinSec;
        private int _cogWinSwitches;
        private int _cogWinPauses;
        private double _cogWinGazeSec;
        private double _cogWinPendingIdleGazeSec;
        private string _cogWinPendingIdleApp = "";
        private readonly Dictionary<string, double> _cogWinApps = new Dictionary<string, double>();

        private double _prevModIdle = 999;
        private double _prevClickIdle = 999;
        private string _lastObservedFrontBundle = "";
        private string _lastObservedFrontName = "";
        private string _lastObservedScreenId = "";
        private string _lastObservedDayKey = "";
        private readonly Dictionary<string, string> _appIconCache = new Dictionary<string, string>();

        private static readonly HashSet<string> IgnoredIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "win.movenow", "win.explorer", "win.shellexperiencehost", "win.searchhost",
            "win.lockapp", "win.applicationframehost", "win.idle"
        };

        public TelemetryRecorder(string customDataDir = null)
        {
            string dir = customDataDir ?? Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MoveNow"
            );
            Directory.CreateDirectory(dir);
            _storePath = Path.Combine(dir, "telemetry-v1.json");
            LoadFromDisk();
        }

        private void LoadFromDisk()
        {
            try
            {
                if (!File.Exists(_storePath)) return;
                string raw = File.ReadAllText(_storePath);
                var decoded = JsonConvert.DeserializeObject<StoreFile>(raw);
                if (decoded != null)
                {
                    _store = decoded;
                    HealHistoricalRecords();
                }
            }
            catch
            {
                _store = new StoreFile();
            }
        }

        private void HealHistoricalRecords()
        {
            foreach (var kv in _store.Days)
            {
                var rec = kv.Value;
                if (rec == null) continue;
                if (rec.FocusEpisodes != null)
                {
                    int before = rec.FocusEpisodes.Count;
                    rec.FocusEpisodes.RemoveAll(e => e != null && (e.EndTs - e.StartTs) < 120 && e.DurationSec >= 300);
                    if (rec.FocusEpisodes.Count != before) _dirty = true;
                }
                if (rec.SittingEpisodes != null && rec.SittingEpisodes.Count > 0)
                {
                    var peak = rec.SittingEpisodes.OrderByDescending(x => x.DurationSec).First();
                    if (Math.Abs(rec.LongestSittingStreakSec - peak.DurationSec) > 30)
                    {
                        rec.LongestSittingStreakSec = peak.DurationSec;
                        if (peak.StartHHMM != null && peak.StartHHMM.Length >= 2 && int.TryParse(peak.StartHHMM.Substring(0, 2), out var ph))
                        {
                            rec.LongestSittingPeakHour = ph;
                        }
                        _dirty = true;
                    }
                }
            }
        }

        public double ActiveOngoingWorkSeedSec()
        {
            string todayKey = DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            if (!_store.Days.TryGetValue(todayKey, out var rec) || rec?.SittingEpisodes == null || rec.SittingEpisodes.Count == 0)
            {
                return 0;
            }
            var last = rec.SittingEpisodes[rec.SittingEpisodes.Count - 1];
            long nowTs = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (last.EndReason != "ongoing" || (nowTs - last.EndTs) >= 900) return 0;
            var lastBr = rec.Breaks?.LastOrDefault(b => b.Ts >= last.StartTs && b.Quality != "snoozed");
            if (lastBr != null) return Math.Max(0, nowTs - lastBr.Ts);
            return Math.Max(0, last.DurationSec);
        }

        public void FlushNow()
        {
            if (!_dirty) return;
            try
            {
                string json = JsonConvert.SerializeObject(_store);
                string tmp = _storePath + ".tmp";
                File.WriteAllText(tmp, json);
                if (File.Exists(_storePath)) File.Delete(_storePath);
                File.Move(tmp, _storePath);
                _dirty = false;
                _lastSaveSec = _saveClock.Elapsed.TotalSeconds;
            }
            catch
            {
                // Non-fatal
            }
        }

        private DailyRecord GetOrCreateDay(string dayKey)
        {
            if (!_store.Days.TryGetValue(dayKey, out var rec) || rec == null)
            {
                rec = new DailyRecord { DayKey = dayKey };
                _store.Days[dayKey] = rec;
            }
            while (rec.Hourly.Count < 24) rec.Hourly.Add(new HourlyBucket());
            _dirty = true;
            return rec;
        }

        private static void AppendTimeline(DailyRecord rec, DateTime now, string kind, string detail)
        {
            rec.Timeline.Add(new TimelineEvent
            {
                Ts = new DateTimeOffset(now).ToUnixTimeSeconds(),
                TimeHHMM = now.ToString("HH:mm", CultureInfo.InvariantCulture),
                Kind = kind,
                Detail = detail
            });
            if (rec.Timeline.Count > 200)
            {
                rec.Timeline.RemoveRange(0, rec.Timeline.Count - 200);
            }
        }

        private void BeginTrackedBreak(JObject prevSnapshot, JObject nextSnapshot, string frontBundleId, string frontAppName)
        {
            _trackingBreak = true;
            _breakKind = nextSnapshot.Value<string>("breakKind") ?? "full";
            _breakTriggerSource = nextSnapshot.Value<string>("breakTriggerSource") ?? "scheduled";
            _breakTotalSec = 0;
            _breakHandsOffSec = 0;
            _breakSettleDelaySec = 0;
            _breakHasSettled = false;
            double prevWorked = prevSnapshot.Value<double?>("workElapsedSec")
                ?? nextSnapshot.Value<double?>("workElapsedSec")
                ?? 0;
            _breakWorkedMinBefore = Math.Max(1, (int)Math.Round(prevWorked / 60.0));
            _breakSittingMinBefore = Math.Max(_breakWorkedMinBefore, (int)Math.Round(_currentSittingStreakSec / 60.0));
            bool validFront = !string.IsNullOrEmpty(frontBundleId) && !IgnoredIds.Contains(frontBundleId);
            _breakFrontBundle = validFront ? frontBundleId : _lastObservedFrontBundle;
            _breakFrontName = validFront ? frontAppName : _lastObservedFrontName;
        }

        private void RecordPreAlertSnooze(DailyRecord rec, DateTime now, long nowTs, int hour, JObject prevSnapshot, List<EngineEvent> events, string frontBundleId, string frontAppName)
        {
            var snoozeEv = events.FirstOrDefault(e => e.Type == "snoozed");
            string kind = snoozeEv?.Payload?.Value<string>("breakKind")
                ?? prevSnapshot.Value<string>("pendingBreakKind")
                ?? "full";
            double prevWorked = prevSnapshot.Value<double?>("workElapsedSec") ?? 0;
            int workedMin = Math.Max(1, (int)Math.Round(prevWorked / 60.0));
            int sitMin = Math.Max(workedMin, (int)Math.Round(_currentSittingStreakSec / 60.0));
            bool validFront = !string.IsNullOrEmpty(frontBundleId) && !IgnoredIds.Contains(frontBundleId);
            string effBundle = validFront ? frontBundleId : _lastObservedFrontBundle;
            string effName = validFront ? frontAppName : _lastObservedFrontName;

            _sitEpSnoozes += 1;
            if (!string.IsNullOrEmpty(effBundle))
            {
                var st = GetOrCreateApp(rec, effBundle, effName, "");
                st.SnoozeCount += 1;
            }
            string appSuffix = string.IsNullOrEmpty(effName) ? "" : $"（{effName}）";
            AppendTimeline(rec, now, "snooze", $"先忙完这阵{appSuffix}");
            rec.Breaks.Add(new BreakRecord
            {
                Ts = nowTs,
                Hour = hour,
                Kind = kind,
                Quality = "snoozed",
                DurationSec = 0,
                HandsOffRatio = 0,
                WorkedMinBefore = workedMin,
                FrontAppBundleId = effBundle,
                FrontAppName = effName,
                SittingMinBefore = sitMin,
                SettleDelaySec = 0
            });
            if (rec.Breaks.Count > 80) rec.Breaks.RemoveRange(0, rec.Breaks.Count - 80);
        }

        private void FinalizeTrackedBreak(DailyRecord rec, DateTime now, long nowTs, int hour, JObject prevSnapshot, JObject nextSnapshot, List<EngineEvent> events)
        {
            if (!_trackingBreak) return;
            _trackingBreak = false;
            string phase = nextSnapshot.Value<string>("phase") ?? "working";
            bool quietPending = nextSnapshot.Value<bool?>("quietSealPending") ?? false;
            bool enteredSeal = events.Any(e => e.Type == "enter_sealed_mode") || (phase == "sealed" && !quietPending);
            bool wasSnoozed = events.Any(e => e.Type == "snoozed");
            double prevBreakRem = prevSnapshot.Value<double?>("breakRemainingSec") ?? 0;
            bool wasSkipped = events.Any(e => e.Type == "break_skipped") || (_breakTotalSec < 8.0 && prevBreakRem > 5.0);

            if (_breakTriggerSource == "manual" && !enteredSeal && (wasSnoozed || wasSkipped))
            {
                if (_breakTotalSec < 10.0)
                {
                    rec.Hourly[hour].RestSec = Math.Max(0, rec.Hourly[hour].RestSec - _breakTotalSec);
                }
                return;
            }

            double ratio = _breakTotalSec > 0 ? Math.Min(1.0, _breakHandsOffSec / _breakTotalSec) : 1.0;
            string quality;
            if (enteredSeal)
            {
                quality = "away_seal";
                _activeSealBreakStartTs = nowTs - (long)Math.Round(_breakTotalSec);
                ResetSittingEpisode(rec, now, nowTs, "away_seal");
            }
            else if (wasSnoozed)
            {
                quality = "snoozed";
                _sitEpSnoozes += 1;
            }
            else if (wasSkipped)
            {
                quality = "skipped";
                _sitEpSnoozes += 1;
            }
            else if (ratio >= 0.72)
            {
                quality = "hands_off";
                _sitEpInPlaceBreaks += 1;
            }
            else
            {
                quality = "restless";
                _sitEpInPlaceBreaks += 1;
            }

            if (quality == "snoozed" || quality == "skipped")
            {
                if (!string.IsNullOrEmpty(_breakFrontBundle))
                {
                    var st = GetOrCreateApp(rec, _breakFrontBundle, _breakFrontName, "");
                    if (quality == "snoozed") st.SnoozeCount += 1;
                    else st.SkipCount += 1;
                }
                string appSuffix = string.IsNullOrEmpty(_breakFrontName) ? "" : $"（{_breakFrontName}）";
                AppendTimeline(rec, now, "snooze", quality == "snoozed" ? $"先忙完这阵{appSuffix}" : $"跳过本轮休息{appSuffix}");
            }
            else
            {
                string qText = enteredSeal ? "离座封存回血" : (quality == "hands_off" ? "完成原位松手放松" : "半松手轻度小憩");
                AppendTimeline(rec, now, "break_done", $"{qText} {(int)Math.Round(_breakTotalSec)}s");
            }

            rec.Breaks.Add(new BreakRecord
            {
                Ts = nowTs,
                Hour = hour,
                Kind = _breakKind,
                Quality = quality,
                DurationSec = (int)Math.Round(_breakTotalSec),
                HandsOffRatio = Math.Round(ratio * 100.0) / 100.0,
                WorkedMinBefore = _breakWorkedMinBefore,
                FrontAppBundleId = _breakFrontBundle,
                FrontAppName = _breakFrontName,
                SittingMinBefore = _breakSittingMinBefore,
                SettleDelaySec = (int)Math.Round(_breakSettleDelaySec)
            });
            if (rec.Breaks.Count > 80) rec.Breaks.RemoveRange(0, rec.Breaks.Count - 80);
        }

        public void RecordActionTransition(SensorReading sensor, JObject prevSnapshot, JObject nextSnapshot, List<EngineEvent> events)
        {
            DateTime now = DateTime.Now;
            int hour = Math.Max(0, Math.Min(23, now.Hour));
            long nowTs = new DateTimeOffset(now).ToUnixTimeSeconds();
            string dayKey = nextSnapshot.Value<string>("dayKey") ?? sensor?.DayKey ?? now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            string prevPhase = prevSnapshot.Value<string>("phase") ?? "working";
            string nextPhase = nextSnapshot.Value<string>("phase") ?? "working";
            bool prevIsPreview = prevSnapshot.Value<bool?>("isPreview") ?? false;
            bool nextIsPreview = nextSnapshot.Value<bool?>("isPreview") ?? false;
            string frontBundle = sensor?.FrontAppBundleId ?? _lastObservedFrontBundle;
            string frontName = sensor?.FrontAppName ?? _lastObservedFrontName;

            var rec = GetOrCreateDay(dayKey);
            if (_trackingBreak && (nextPhase != "resting" || nextIsPreview || events.Any(e => e.Type == "show_break")))
            {
                FinalizeTrackedBreak(rec, now, nowTs, hour, prevSnapshot, nextSnapshot, events);
            }
            else if (prevPhase == "pre_alert" && !prevIsPreview && events.Any(e => e.Type == "snoozed"))
            {
                RecordPreAlertSnooze(rec, now, nowTs, hour, prevSnapshot, events, frontBundle, frontName);
            }

            if (nextPhase == "resting" && !nextIsPreview && !_trackingBreak)
            {
                BeginTrackedBreak(prevSnapshot, nextSnapshot, frontBundle, frontName);
            }

            if (prevPhase == "sealed" && nextPhase != "sealed" && _activeSealBreakStartTs > 0)
            {
                if (rec.Breaks.Count > 0 && rec.Breaks[rec.Breaks.Count - 1].Quality == "away_seal")
                {
                    int fullAway = (int)Math.Max(rec.Breaks[rec.Breaks.Count - 1].DurationSec, nowTs - _activeSealBreakStartTs);
                    if (fullAway <= 4 * 3600) rec.Breaks[rec.Breaks.Count - 1].AwaySec = fullAway;
                }
                _activeSealBreakStartTs = 0;
            }
        }

        public void RecordTick(SensorReading sensor, JObject prevSnapshot, JObject nextSnapshot, List<EngineEvent> events)
        {
            double dt = Math.Max(0.05, Math.Min(10.0, sensor.DtSec));
            DateTime now = DateTime.Now;
            int hour = Math.Max(0, Math.Min(23, now.Hour));
            int minute = now.Minute;
            long nowTs = new DateTimeOffset(now).ToUnixTimeSeconds();
            string phase = nextSnapshot.Value<string>("phase") ?? "working";
            string prevPhase = prevSnapshot.Value<string>("phase") ?? "working";
            bool idlePaused = nextSnapshot.Value<bool?>("idlePaused") ?? false;
            double minIdle = Math.Min(sensor.SecondsSinceLastKey, sensor.SecondsSinceLastMouse);
            bool isValidApp = !string.IsNullOrEmpty(sensor.FrontAppBundleId) && !IgnoredIds.Contains(sensor.FrontAppBundleId);

            bool modEdge = sensor.SecondsSinceLastModifier < 0.65 && sensor.SecondsSinceLastModifier + 0.08 < _prevModIdle;
            bool clickEdge = sensor.SecondsSinceLastClick < 0.65 && sensor.SecondsSinceLastClick + 0.08 < _prevClickIdle;
            _prevModIdle = sensor.SecondsSinceLastModifier;
            _prevClickIdle = sensor.SecondsSinceLastClick;

            if (!string.IsNullOrEmpty(_lastObservedDayKey) && _lastObservedDayKey != sensor.DayKey)
            {
                DateTime prevEnd = now.Date.AddSeconds(-1);
                long prevEndTs = new DateTimeOffset(prevEnd).ToUnixTimeSeconds();
                var prevRec = GetOrCreateDay(_lastObservedDayKey);
                FlushCognitiveWindow(prevRec, prevEnd, prevEndTs, true, false);
                ResetWristBurst(prevRec, prevEnd, prevEndTs);
                ResetSittingEpisode(prevRec, prevEnd, prevEndTs, "lock_away");
            }
            _lastObservedDayKey = sensor.DayKey;

            var rec = GetOrCreateDay(sensor.DayKey);
            rec.DisplayTopology = sensor.DisplayTopology;

            if (isValidApp && sensor.FrontAppBundleId != _lastObservedFrontBundle && !sensor.IsLockedOrAsleep)
            {
                if (!string.IsNullOrEmpty(_lastObservedFrontBundle))
                {
                    rec.Hourly[hour].AppSwitchCount += 1;
                    _cogWinSwitches += 1;
                }
                _lastObservedFrontBundle = sensor.FrontAppBundleId;
                _lastObservedFrontName = sensor.FrontAppName;
                _currentAppSittingSec = 0;
            }

            long dayStartTs = new DateTimeOffset(now.Date).ToUnixTimeSeconds();
            bool hasStartedDaytimeWork = rec.LastActiveTs >= dayStartTs + 5 * 3600;

            if (sensor.IsLockedOrAsleep)
            {
                if (!_wasLocked)
                {
                    _wasLocked = true;
                    _lockedStartedSec = _saveClock.Elapsed.TotalSeconds;
                    FlushCognitiveWindow(rec, now, nowTs, true, true);
                    ResetWristBurst(rec, now, nowTs);
                    ResetSittingEpisode(rec, now, nowTs, "lock_away");
                }
                rec.Hourly[hour].AwayLockedSec += dt;
                _currentMeetingStreakSec = 0;
                if (hasStartedDaytimeWork && ((hour == 11 && minute >= 30) || hour == 12 || hour == 13))
                {
                    _currentMiddayAwaySec += dt;
                    if (_currentMiddayAwaySec > rec.LongestMiddayAwaySec) rec.LongestMiddayAwaySec = _currentMiddayAwaySec;
                }
                return;
            }
            else if (_wasLocked)
            {
                _wasLocked = false;
                double awayDur = Math.Max(0, _saveClock.Elapsed.TotalSeconds - _lockedStartedSec);
                int awayMins = (int)Math.Round(awayDur / 60.0);
                if (hasStartedDaytimeWork && awayMins >= 15 && awayMins <= 240 && hour >= 11 && hour <= 15 && awayDur > rec.LongestMiddayAwaySec)
                {
                    rec.LongestMiddayAwaySec = awayDur;
                }
                _currentMiddayAwaySec = 0;
                if (_activeSealBreakStartTs > 0 && rec.Breaks.Count > 0 && rec.Breaks[rec.Breaks.Count - 1].Quality == "away_seal")
                {
                    int fullAway = (int)Math.Max(rec.Breaks[rec.Breaks.Count - 1].DurationSec, nowTs - _activeSealBreakStartTs);
                    if (fullAway <= 4 * 3600) rec.Breaks[rec.Breaks.Count - 1].AwaySec = fullAway;
                    _activeSealBreakStartTs = 0;
                }
                if (awayMins >= 240) AppendTimeline(rec, now, "unlock", "长休归来入座 · 新一轮起算");
                else if (awayMins >= 60) AppendTimeline(rec, now, "unlock", $"锁屏离座 {awayMins / 60}h{awayMins % 60}m 归来 · 新一轮起算");
                else if (awayMins >= 2) AppendTimeline(rec, now, "unlock", $"锁屏离座 {awayMins}m 归来 · 新一轮起算");
            }

            bool quietSealPending = nextSnapshot.Value<bool?>("quietSealPending") ?? false;
            bool isPreview = nextSnapshot.Value<bool?>("isPreview") ?? false;
            if ((phase == "resting" || phase == "sealed") && !quietSealPending && !isPreview)
            {
                rec.Hourly[hour].RestSec += dt;
                ResetWristBurst(rec, now, nowTs);
                if (phase == "resting")
                {
                    if (!_trackingBreak)
                    {
                        BeginTrackedBreak(prevSnapshot, nextSnapshot, sensor.FrontAppBundleId, sensor.FrontAppName);
                    }
                    _breakTotalSec += dt;
                    bool handsOffPaused = nextSnapshot.Value<bool?>("handsOffPaused") ?? false;
                    if (!handsOffPaused && minIdle >= 1.2)
                    {
                        _breakHandsOffSec += dt;
                        if (_breakHandsOffSec >= 2.0) _breakHasSettled = true;
                    }
                    else if (!_breakHasSettled)
                    {
                        _breakSettleDelaySec += dt;
                    }
                }
                else if (phase == "sealed")
                {
                    FlushCognitiveWindow(rec, now, nowTs, true, true);
                    ResetSittingEpisode(rec, now, nowTs, "away_seal");
                }
            }

            var quietConfirmEv = events.FirstOrDefault(e => e.Type == "quiet_seal_confirmed");
            if (quietConfirmEv != null)
            {
                double rawRollback = quietConfirmEv.Payload.Value<double?>("rollbackSec") ?? 240.0;
                double pendingLeadSec = 7.0;
                double prevWorked = prevSnapshot.Value<double?>("workElapsedSec") ?? 0;
                int workedMin = Math.Max(1, (int)Math.Round(Math.Max(0, prevWorked - rawRollback) / 60.0));
                int sitMin = Math.Max(workedMin, (int)Math.Round(Math.Max(0, _currentSittingStreakSec - _unconfirmedIdleSec) / 60.0));

                double remToDeduct = rawRollback;
                double gazeDeduct = Math.Min(rec.Hourly[hour].PassiveGazeSec, Math.Min(60.0, remToDeduct));
                rec.Hourly[hour].PassiveGazeSec -= gazeDeduct;
                remToDeduct -= gazeDeduct;
                double activeDeduct = Math.Min(rec.Hourly[hour].ActiveInputSec, remToDeduct);
                rec.Hourly[hour].ActiveInputSec -= activeDeduct;
                rec.Hourly[hour].RestSec += (rawRollback + pendingLeadSec);

                if (isValidApp && rec.Apps != null && rec.Apps.TryGetValue(sensor.FrontAppBundleId, out var appSt))
                {
                    double appGazeDeduct = Math.Min(appSt.GazeSec, 60.0);
                    appSt.GazeSec -= appGazeDeduct;
                    double appActDeduct = Math.Min(appSt.ActiveSec, Math.Max(0, rawRollback - appGazeDeduct));
                    appSt.ActiveSec -= appActDeduct;
                }

                int totalAwaySoFar = (int)Math.Round(rawRollback + pendingLeadSec);
                _activeSealBreakStartTs = nowTs - totalAwaySoFar;
                FlushCognitiveWindow(rec, now, nowTs, true, true);
                ResetWristBurst(rec, now, nowTs);
                ResetSittingEpisode(rec, now, nowTs, "away_seal");
                AppendTimeline(rec, now, "break_done", "忙完离座自动封存回血");

                rec.Breaks.Add(new BreakRecord
                {
                    Ts = nowTs - (long)Math.Round(rawRollback),
                    Hour = hour,
                    Kind = "full",
                    Quality = "away_seal",
                    DurationSec = (int)Math.Round(rawRollback),
                    HandsOffRatio = 1.0,
                    WorkedMinBefore = workedMin,
                    FrontAppBundleId = sensor.FrontAppBundleId,
                    FrontAppName = sensor.FrontAppName,
                    SittingMinBefore = sitMin,
                    SettleDelaySec = 0,
                    AwaySec = totalAwaySoFar
                });
                if (rec.Breaks.Count > 80) rec.Breaks.RemoveRange(0, rec.Breaks.Count - 80);
            }

            if (prevPhase == "resting" && (phase != "resting" || isPreview) && _trackingBreak)
            {
                FinalizeTrackedBreak(rec, now, nowTs, hour, prevSnapshot, nextSnapshot, events);
            }

            if (phase == "waiting_activity" && !sensor.IsMeetingActive)
            {
                if (minIdle >= 900)
                {
                    if (!_wasAwayWaiting && prevPhase == "working")
                    {
                        _wasAwayWaiting = true;
                        AppendTimeline(rec, now, "away_reset", "离座超 15m · 自动清零重算");
                    }
                    FlushCognitiveWindow(rec, now, nowTs, true, true);
                    ResetWristBurst(rec, now, nowTs);
                    ResetSittingEpisode(rec, now, nowTs, "idle_15m");
                    rec.Hourly[hour].AwayLockedSec += dt;
                }
                return;
            }
            _wasAwayWaiting = false;

            if (phase == "working" || phase == "pre_alert" || phase == "typing_deferral")
            {
                _currentMiddayAwaySec = 0;
                if (_activeSealBreakStartTs > 0 && minIdle < 20.0 && rec.Breaks.Count > 0 && rec.Breaks[rec.Breaks.Count - 1].Quality == "away_seal")
                {
                    int fullAway = (int)Math.Max(rec.Breaks[rec.Breaks.Count - 1].DurationSec, nowTs - _activeSealBreakStartTs);
                    if (fullAway <= 4 * 3600) rec.Breaks[rec.Breaks.Count - 1].AwaySec = fullAway;
                    _activeSealBreakStartTs = 0;
                }
                if (rec.FirstActiveTs == 0 && minIdle < 15) rec.FirstActiveTs = nowTs;
                if (minIdle < 60 || sensor.IsMeetingActive) rec.LastActiveTs = nowTs;

                if (minIdle < 900 || sensor.IsMeetingActive)
                {
                    if (_sitEpStartTs == 0)
                    {
                        _sitEpStartTs = nowTs;
                        _sitEpStartHHMM = now.ToString("HH:mm", CultureInfo.InvariantCulture);
                    }
                    if (minIdle < 20.0 || sensor.IsMeetingActive)
                    {
                        _lastConfirmedAtDeskTs = nowTs;
                        _lastConfirmedAtDeskHHMM = now.ToString("HH:mm", CultureInfo.InvariantCulture);
                        _unconfirmedIdleSec = 0;
                        if (_sitEpPendingGazeSec > 0 && !string.IsNullOrEmpty(_sitEpPendingGazeBundle))
                        {
                            if (!_sitEpApps.TryGetValue(_sitEpPendingGazeBundle, out var gcur))
                            {
                                gcur = (_sitEpPendingGazeBundle, _sitEpPendingGazeName, 0, 0, 0);
                            }
                            gcur.Gaze += _sitEpPendingGazeSec;
                            _sitEpApps[_sitEpPendingGazeBundle] = gcur;
                            _sitEpPendingGazeSec = 0;
                            _sitEpPendingGazeBundle = "";
                            _sitEpPendingGazeName = "";
                        }
                    }
                    else
                    {
                        _unconfirmedIdleSec += dt;
                        if (idlePaused && !sensor.IsMeetingActive && isValidApp)
                        {
                            _sitEpPendingGazeSec += dt;
                            _sitEpPendingGazeBundle = sensor.FrontAppBundleId;
                            _sitEpPendingGazeName = sensor.FrontAppName;
                        }
                    }
                    _currentSittingStreakSec += dt;
                    double confirmedSitSec = Math.Max(0, _currentSittingStreakSec - _unconfirmedIdleSec);
                    if (confirmedSitSec > rec.LongestSittingStreakSec)
                    {
                        rec.LongestSittingStreakSec = confirmedSitSec;
                        rec.LongestSittingPeakHour = hour;
                    }
                    if (isValidApp && (minIdle < 180.0 || sensor.IsMeetingActive))
                    {
                        if (!_sitEpApps.TryGetValue(sensor.FrontAppBundleId, out var cur))
                        {
                            cur = (sensor.FrontAppBundleId, sensor.FrontAppName, 0, 0, 0);
                        }
                        cur.Name = sensor.FrontAppName;
                        if (sensor.IsMeetingActive) cur.Meet += dt;
                        else cur.Active += dt;
                        _sitEpApps[sensor.FrontAppBundleId] = cur;
                    }
                    if (_currentSittingStreakSec >= 180.0)
                    {
                        UpsertSittingEpisode(rec, now, nowTs, "ongoing", false);
                    }
                }

                if (sensor.IsMeetingActive)
                {
                    _wasInMeeting = true;
                    rec.Hourly[hour].MeetingSec += dt;
                    if (sensor.IsMicActive) rec.Hourly[hour].MicSec += dt;
                    if (sensor.IsCameraActive) rec.Hourly[hour].CameraSec += dt;
                    _currentMeetingStreakSec += dt;
                    if (_currentMeetingStreakSec > rec.LongestMeetingStreakSec) rec.LongestMeetingStreakSec = _currentMeetingStreakSec;
                }
                else if (_wasInMeeting)
                {
                    _wasInMeeting = false;
                    if (_currentMeetingStreakSec >= 600)
                    {
                        AppendTimeline(rec, now, "meeting_end", $"结束 {(int)Math.Round(_currentMeetingStreakSec / 60.0)}m 通话/会议");
                    }
                    _currentMeetingStreakSec = 0;
                }

                if (minIdle < 90.0 || sensor.IsMeetingActive)
                {
                    if (_cogWinStartTs == 0)
                    {
                        long backdateSec = (long)Math.Round(_cogWinPendingIdleGazeSec);
                        _cogWinStartTs = nowTs - backdateSec;
                        _cogWinStartHHMM = DateTimeOffset.FromUnixTimeSeconds(_cogWinStartTs).LocalDateTime.ToString("HH:mm", CultureInfo.InvariantCulture);
                    }
                    if (_cogWinPendingIdleGazeSec > 0)
                    {
                        _cogWinSec += _cogWinPendingIdleGazeSec;
                        _cogWinGazeSec += _cogWinPendingIdleGazeSec;
                        if (!string.IsNullOrEmpty(_cogWinPendingIdleApp))
                        {
                            _cogWinApps[_cogWinPendingIdleApp] = (_cogWinApps.TryGetValue(_cogWinPendingIdleApp, out var prev) ? prev : 0) + _cogWinPendingIdleGazeSec;
                        }
                        _cogWinPendingIdleGazeSec = 0;
                        _cogWinPendingIdleApp = "";
                    }
                    _cogWinSec += dt;
                    if (isValidApp)
                    {
                        _cogWinApps[sensor.FrontAppName] = (_cogWinApps.TryGetValue(sensor.FrontAppName, out var prev) ? prev : 0) + dt;
                    }
                }

                if (idlePaused && !sensor.IsMeetingActive)
                {
                    if (!_wasIdleFrozen)
                    {
                        _wasIdleFrozen = true;
                        AppendTimeline(rec, now, "idle_freeze", "静看思考留白");
                    }
                    rec.Hourly[hour].PassiveGazeSec += dt;
                    _cogWinPendingIdleGazeSec += dt;
                    if (isValidApp && string.IsNullOrEmpty(_cogWinPendingIdleApp))
                    {
                        _cogWinPendingIdleApp = sensor.FrontAppName;
                    }
                    ResetWristBurst(rec, now, nowTs);
                    if (!string.IsNullOrEmpty(sensor.FrontAppBundleId))
                    {
                        var st = GetOrCreateApp(rec, sensor.FrontAppBundleId, sensor.FrontAppName, sensor.FrontExePath);
                        st.GazeSec += dt;
                        _currentAppSittingSec += dt;
                        double confirmedAppSec = Math.Max(0, _currentAppSittingSec - _unconfirmedIdleSec);
                        if (confirmedAppSec > st.LongestSittingSec) st.LongestSittingSec = confirmedAppSec;
                    }
                }
                else
                {
                    _wasIdleFrozen = false;
                    if (minIdle < 180)
                    {
                        rec.Hourly[hour].ActiveInputSec += dt;
                        rec.Hourly[hour].MouseTravelPx += sensor.MouseDeltaPx;
                        if (sensor.IsPureLaptopPosture) rec.LaptopPostureSec = (rec.LaptopPostureSec ?? 0) + dt;
                        else if (sensor.HasExternalKeyboard) rec.ExternalKbSec = (rec.ExternalKbSec ?? 0) + dt;

                        bool keyRecent = sensor.SecondsSinceLastKey < 5.0;
                        bool dragRecent = sensor.SecondsSinceLastDrag < 1.2;
                        if (keyRecent)
                        {
                            rec.Hourly[hour].KeyActiveSec += dt;
                            _wasInTypingBurst = true;
                        }
                        if (modEdge) rec.Hourly[hour].ModChordHits += 1;
                        if (clickEdge) rec.Hourly[hour].MouseClickHits += 1;
                        if (dragRecent) rec.Hourly[hour].MouseDragSec += dt;

                        if (minIdle >= 12.0)
                        {
                            if (_wasInTypingBurst && !_wasMicroPaused && minIdle <= 90.0)
                            {
                                rec.Hourly[hour].MicroPauseCount += 1;
                                _cogWinPauses += 1;
                                _wasMicroPaused = true;
                            }
                            ResetWristBurst(rec, now, nowTs);
                        }
                        else
                        {
                            _wasMicroPaused = false;
                            if (_wbStartTs == 0)
                            {
                                _wbStartTs = nowTs;
                                _wbStartHHMM = now.ToString("HH:mm", CultureInfo.InvariantCulture);
                            }
                            _currentUnbrokenInputSec += dt;
                            if (keyRecent) _wbKeySec += dt;
                            if (modEdge) _wbModHits += 1;
                            if (dragRecent) _wbDragSec += dt;
                            if (isValidApp)
                            {
                                _wbApps[sensor.FrontAppName] = (_wbApps.TryGetValue(sensor.FrontAppName, out var prev) ? prev : 0) + dt;
                            }
                            if (_currentUnbrokenInputSec > rec.LongestUnbrokenInputSec)
                            {
                                rec.LongestUnbrokenInputSec = _currentUnbrokenInputSec;
                            }
                            if (_currentUnbrokenInputSec >= 120.0)
                            {
                                UpsertWristBurstEpisode(rec, now, nowTs);
                            }
                        }

                        if (hour > 21 || (hour == 21 && minute >= 30) || hour < 5)
                        {
                            rec.LateNightActiveSec += dt;
                        }

                        if (!string.IsNullOrEmpty(sensor.FrontAppBundleId))
                        {
                            var st = GetOrCreateApp(rec, sensor.FrontAppBundleId, sensor.FrontAppName, sensor.FrontExePath);
                            if (sensor.IsMeetingActive) st.MeetingSec += dt;
                            else st.ActiveSec += dt;
                            if (dragRecent) st.DragSec = (st.DragSec ?? 0) + dt;
                            _currentAppSittingSec += dt;
                            if (_currentAppSittingSec > st.LongestSittingSec) st.LongestSittingSec = _currentAppSittingSec;
                        }

                        if (!string.IsNullOrEmpty(sensor.CursorScreenId))
                        {
                            if (!string.IsNullOrEmpty(_lastObservedScreenId) && _lastObservedScreenId != sensor.CursorScreenId)
                            {
                                rec.Hourly[hour].ScreenSwitches = (rec.Hourly[hour].ScreenSwitches ?? 0) + 1;
                            }
                            _lastObservedScreenId = sensor.CursorScreenId;

                            if (!rec.Screens.TryGetValue(sensor.CursorScreenId, out var sc))
                            {
                                sc = new ScreenStat
                                {
                                    Id = sensor.CursorScreenId,
                                    Name = sensor.CursorScreenName,
                                    IsBuiltin = sensor.CursorScreenBuiltin,
                                    IsPrimary = sensor.CursorScreenPrimary,
                                    RelativeRole = sensor.CursorScreenRole
                                };
                                rec.Screens[sensor.CursorScreenId] = sc;
                            }
                            sc.Name = sensor.CursorScreenName;
                            sc.IsPrimary = sensor.CursorScreenPrimary;
                            sc.RelativeRole = sensor.CursorScreenRole;
                            sc.RelX = sensor.CursorScreenRelX;
                            sc.RelY = sensor.CursorScreenRelY;
                            sc.RelW = sensor.CursorScreenRelW;
                            sc.RelH = sensor.CursorScreenRelH;
                            sc.IsPortrait = sensor.CursorScreenPortrait;
                            sc.CursorSec += dt;
                        }

                        FlushCognitiveWindow(rec, now, nowTs, false, false);
                    }
                }
            }

            if (_saveClock.Elapsed.TotalSeconds - _lastSaveSec >= 60.0)
            {
                FlushNow();
            }
        }

        private static AppStat GetOrCreateApp(DailyRecord rec, string bundleId, string name, string exePath)
        {
            if (!rec.Apps.TryGetValue(bundleId, out var st) || st == null)
            {
                st = new AppStat { BundleId = bundleId, Name = name, ExePath = exePath };
                rec.Apps[bundleId] = st;
            }
            if (!string.IsNullOrEmpty(name)) st.Name = name;
            if (!string.IsNullOrEmpty(exePath)) st.ExePath = exePath;
            return st;
        }

        private void UpsertSittingEpisode(DailyRecord rec, DateTime now, long nowTs, string endReason, bool rollBack)
        {
            double effDur = rollBack ? Math.Max(0, _currentSittingStreakSec - _unconfirmedIdleSec) : _currentSittingStreakSec;
            if (_sitEpStartTs <= 0 || effDur < 180.0) return;

            var effectiveApps = new Dictionary<string, (string BundleId, string Name, double Active, double Gaze, double Meet)>(_sitEpApps);
            if (!rollBack && _sitEpPendingGazeSec > 0 && !string.IsNullOrEmpty(_sitEpPendingGazeBundle))
            {
                if (!effectiveApps.TryGetValue(_sitEpPendingGazeBundle, out var gcur))
                {
                    gcur = (_sitEpPendingGazeBundle, _sitEpPendingGazeName, 0, 0, 0);
                }
                gcur.Gaze += _sitEpPendingGazeSec;
                effectiveApps[_sitEpPendingGazeBundle] = gcur;
            }

            var slices = effectiveApps.Values
                .Select(x =>
                {
                    double tot = x.Active + x.Gaze + x.Meet;
                    string mode = (x.Meet >= x.Active && x.Meet >= x.Gaze) ? "meeting" : (x.Gaze > x.Active ? "gaze" : "active");
                    return (Slice: new EpisodeAppSlice { Name = x.Name, Sec = (int)Math.Round(tot), Mode = mode, BundleId = x.BundleId }, Tot: tot);
                })
                .Where(x => x.Tot >= 20)
                .OrderByDescending(x => x.Tot)
                .Take(4)
                .Select(x => x.Slice)
                .ToList();

            long effEndTs = (rollBack && _lastConfirmedAtDeskTs >= _sitEpStartTs) ? _lastConfirmedAtDeskTs : nowTs;
            string effEndHHMM = (rollBack && !string.IsNullOrEmpty(_lastConfirmedAtDeskHHMM))
                ? _lastConfirmedAtDeskHHMM
                : now.ToString("HH:mm", CultureInfo.InvariantCulture);

            var ep = new SittingEpisode
            {
                StartTs = _sitEpStartTs,
                EndTs = effEndTs,
                StartHHMM = _sitEpStartHHMM,
                EndHHMM = effEndHHMM,
                DurationSec = (int)Math.Round(effDur),
                InPlaceBreaks = _sitEpInPlaceBreaks,
                Snoozes = _sitEpSnoozes,
                EndReason = endReason,
                TopApps = slices
            };

            if (rec.SittingEpisodes == null) rec.SittingEpisodes = new List<SittingEpisode>();
            foreach (var item in rec.SittingEpisodes)
            {
                if (item.StartTs != _sitEpStartTs && item.EndReason == "ongoing") item.EndReason = "idle_15m";
            }
            int idx = rec.SittingEpisodes.FindIndex(x => x.StartTs == _sitEpStartTs);
            if (idx >= 0) rec.SittingEpisodes[idx] = ep;
            else
            {
                rec.SittingEpisodes.Add(ep);
                if (rec.SittingEpisodes.Count > 18) rec.SittingEpisodes.RemoveRange(0, rec.SittingEpisodes.Count - 18);
            }
        }

        private void ResetSittingEpisode(DailyRecord rec, DateTime now, long nowTs, string reason)
        {
            if (_currentSittingStreakSec >= 180.0)
            {
                UpsertSittingEpisode(rec, now, nowTs, reason, _unconfirmedIdleSec >= 45.0);
            }
            else if (rec.SittingEpisodes != null)
            {
                rec.SittingEpisodes.RemoveAll(x => x.StartTs == _sitEpStartTs);
            }
            _currentSittingStreakSec = 0;
            _currentAppSittingSec = 0;
            _sitEpStartTs = 0;
            _sitEpStartHHMM = "";
            _sitEpInPlaceBreaks = 0;
            _sitEpSnoozes = 0;
            _unconfirmedIdleSec = 0;
            _sitEpPendingGazeSec = 0;
            _sitEpPendingGazeBundle = "";
            _sitEpPendingGazeName = "";
            _sitEpApps.Clear();
        }

        private void UpsertWristBurstEpisode(DailyRecord rec, DateTime now, long nowTs)
        {
            if (_wbStartTs <= 0 || _currentUnbrokenInputSec < 120.0) return;
            string topApp = _wbApps.Count > 0 ? _wbApps.OrderByDescending(kv => kv.Value).First().Key : "桌面输入";
            double ratio = Math.Min(1.0, Math.Max(0.0, _wbKeySec / Math.Max(1.0, _currentUnbrokenInputSec)));
            var ep = new WristBurstEpisode
            {
                StartTs = _wbStartTs,
                EndTs = nowTs,
                StartHHMM = _wbStartHHMM,
                EndHHMM = now.ToString("HH:mm", CultureInfo.InvariantCulture),
                DurationSec = (int)Math.Round(_currentUnbrokenInputSec),
                PrimaryApp = topApp,
                KeyRatio = Math.Round(ratio * 100.0) / 100.0,
                ModChordHits = _wbModHits,
                DragSec = (int)Math.Round(_wbDragSec)
            };
            if (rec.WristEpisodes == null) rec.WristEpisodes = new List<WristBurstEpisode>();
            int idx = rec.WristEpisodes.FindIndex(x => x.StartTs == _wbStartTs);
            if (idx >= 0) rec.WristEpisodes[idx] = ep;
            else
            {
                rec.WristEpisodes.Add(ep);
                if (rec.WristEpisodes.Count > 16)
                {
                    int minIdx = 0;
                    for (int i = 1; i < rec.WristEpisodes.Count; i++)
                    {
                        if (rec.WristEpisodes[i].DurationSec < rec.WristEpisodes[minIdx].DurationSec) minIdx = i;
                    }
                    rec.WristEpisodes.RemoveAt(minIdx);
                }
            }
        }

        private void ResetWristBurst(DailyRecord rec, DateTime now, long nowTs)
        {
            if (_currentUnbrokenInputSec >= 120.0) UpsertWristBurstEpisode(rec, now, nowTs);
            _currentUnbrokenInputSec = 0;
            _wbStartTs = 0;
            _wbStartHHMM = "";
            _wbKeySec = 0;
            _wbModHits = 0;
            _wbDragSec = 0;
            _wbApps.Clear();
        }

        private void FlushCognitiveWindow(DailyRecord rec, DateTime now, long nowTs, bool forceClose, bool walkedAway)
        {
            if (walkedAway)
            {
                _cogWinPendingIdleGazeSec = 0;
                _cogWinPendingIdleApp = "";
            }
            if (_cogWinStartTs <= 0) return;
            if (!forceClose && _cogWinSec < 480.0) return;

            try
            {
                if (_cogWinSec < 300.0) return;
                var sorted = _cogWinApps.OrderByDescending(x => x.Value).ToList();
                double totalApp = Math.Max(1.0, sorted.Sum(x => x.Value));
                double topShare = sorted.Count > 0 ? sorted[0].Value / totalApp : 0;
                double swPerHr = _cogWinSwitches / Math.Max(0.08, _cogWinSec / 3600.0);

                string kind = null;
                string summary = "";
                if (swPerHr <= 36.0 && topShare >= 0.60 && sorted.Count > 0)
                {
                    kind = "deep_focus";
                    int pct = (int)Math.Round(topShare * 100);
                    summary = sorted.Count >= 2 && (sorted[1].Value / totalApp) >= 0.18
                        ? $"{sorted[0].Key} ({pct}%) + {sorted[1].Key}"
                        : $"{sorted[0].Key} ({pct}%)";
                }
                else if (swPerHr >= 60.0 && sorted.Count >= 2)
                {
                    kind = "high_switch";
                    summary = string.Join(" ↔ ", sorted.Take(3).Select(x => x.Key));
                }
                if (kind == null) return;

                long effEndTs = (walkedAway && _lastConfirmedAtDeskTs >= _cogWinStartTs) ? _lastConfirmedAtDeskTs : nowTs;
                string endHHMM = (walkedAway && !string.IsNullOrEmpty(_lastConfirmedAtDeskHHMM))
                    ? _lastConfirmedAtDeskHHMM
                    : now.ToString("HH:mm", CultureInfo.InvariantCulture);

                if (rec.FocusEpisodes == null) rec.FocusEpisodes = new List<FocusEpisode>();
                if (rec.FocusEpisodes.Count > 0 &&
                    rec.FocusEpisodes[rec.FocusEpisodes.Count - 1].Kind == kind &&
                    (_cogWinStartTs - rec.FocusEpisodes[rec.FocusEpisodes.Count - 1].EndTs) <= 240)
                {
                    var last = rec.FocusEpisodes[rec.FocusEpisodes.Count - 1];
                    last.EndTs = effEndTs;
                    last.EndHHMM = endHHMM;
                    last.DurationSec += (int)Math.Round(_cogWinSec);
                    last.SwitchCount += _cogWinSwitches;
                    last.MicroPauses += _cogWinPauses;
                    last.GazeSec += (int)Math.Round(_cogWinGazeSec);
                }
                else
                {
                    rec.FocusEpisodes.Add(new FocusEpisode
                    {
                        StartTs = _cogWinStartTs,
                        EndTs = effEndTs,
                        StartHHMM = _cogWinStartHHMM,
                        EndHHMM = endHHMM,
                        DurationSec = (int)Math.Round(_cogWinSec),
                        Kind = kind,
                        AppsSummary = summary,
                        SwitchCount = _cogWinSwitches,
                        MicroPauses = _cogWinPauses,
                        GazeSec = (int)Math.Round(_cogWinGazeSec)
                    });
                    if (rec.FocusEpisodes.Count > 18) rec.FocusEpisodes.RemoveRange(0, rec.FocusEpisodes.Count - 18);
                }
            }
            finally
            {
                _cogWinStartTs = 0;
                _cogWinStartHHMM = "";
                _cogWinSec = 0;
                _cogWinSwitches = 0;
                _cogWinPauses = 0;
                _cogWinGazeSec = 0;
                _cogWinPendingIdleGazeSec = 0;
                _cogWinPendingIdleApp = "";
                _cogWinApps.Clear();
            }
        }

        private string IconDataUrl(string bundleId, string exePath)
        {
            if (string.IsNullOrEmpty(bundleId) || IgnoredIds.Contains(bundleId) || string.IsNullOrEmpty(exePath)) return null;
            if (_appIconCache.TryGetValue(bundleId, out var cached)) return string.IsNullOrEmpty(cached) ? null : cached;

            try
            {
                if (!File.Exists(exePath))
                {
                    _appIconCache[bundleId] = "";
                    return null;
                }
                using (var ico = Icon.ExtractAssociatedIcon(exePath))
                {
                    if (ico == null)
                    {
                        _appIconCache[bundleId] = "";
                        return null;
                    }
                    using (var rawBmp = ico.ToBitmap())
                    using (var scaled = new Bitmap(48, 48))
                    using (var g = Graphics.FromImage(scaled))
                    using (var ms = new MemoryStream())
                    {
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        g.SmoothingMode = SmoothingMode.AntiAlias;
                        g.DrawImage(rawBmp, 0, 0, 48, 48);
                        scaled.Save(ms, ImageFormat.Png);
                        string url = "data:image/png;base64," + Convert.ToBase64String(ms.ToArray());
                        _appIconCache[bundleId] = url;
                        return url;
                    }
                }
            }
            catch
            {
                _appIconCache[bundleId] = "";
                return null;
            }
        }

        private static string IsoWeekKey(DateTime date)
        {
            var cal = CultureInfo.InvariantCulture.Calendar;
            int week = cal.GetWeekOfYear(date, CalendarWeekRule.FirstFourDayWeek, DayOfWeek.Monday);
            return $"{date.Year:0000}-W{week:00}";
        }

        private static List<string> RecentDayKeys(int count, DateTime end)
        {
            var list = new List<string>(count);
            for (int i = count - 1; i >= 0; i--)
            {
                list.Add(end.AddDays(-i).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
            }
            return list;
        }

        public JObject BuildWeeklyPostcardPayload(JObject snapshot, bool isPreview)
        {
            DateTime now = DateTime.Now;
            var keys7 = RecentDayKeys(7, now);
            var settings = snapshot["settings"] as JObject ?? new JObject();
            string theme = settings.Value<string>("theme") ?? "geometric";
            string rawNat = settings.Value<string>("natureStyle") ?? "auto";
            string natureStyle = rawNat == "auto" ? (snapshot.Value<string>("activeNatureStyle") ?? "sunlight") : rawNat;

            double totalDeskSec = 0;
            double totalGazeSec = 0;
            double maxSitSec = 0;
            int genuineBreaks = 0;
            int awaySeals = 0;
            var appTotals = new Dictionary<string, (string Name, double Sec)>();

            foreach (string k in keys7)
            {
                if (!_store.Days.TryGetValue(k, out var rec) || rec == null) continue;
                if (rec.LongestSittingStreakSec > maxSitSec) maxSitSec = rec.LongestSittingStreakSec;
                foreach (var h in rec.Hourly)
                {
                    totalDeskSec += h.ActiveInputSec + h.PassiveGazeSec + h.MeetingSec;
                    totalGazeSec += h.PassiveGazeSec;
                }
                foreach (var b in rec.Breaks)
                {
                    if (b.Quality == "away_seal") { awaySeals++; genuineBreaks++; }
                    else if (b.Quality == "hands_off" || (b.Quality == "restless" && b.HandsOffRatio >= 0.72)) genuineBreaks++;
                }
                foreach (var kv in rec.Apps)
                {
                    if (IgnoredIds.Contains(kv.Key)) continue;
                    double s = kv.Value.ActiveSec + kv.Value.GazeSec + kv.Value.MeetingSec;
                    double prev = appTotals.TryGetValue(kv.Key, out var ex) ? ex.Sec : 0;
                    appTotals[kv.Key] = (kv.Value.Name, prev + s);
                }
            }

            string topApp = appTotals.Count > 0 ? appTotals.Values.OrderByDescending(x => x.Sec).First().Name : "";
            int maxSitMin = (int)Math.Round(maxSitSec / 60.0);
            int totalDeskMin = (int)Math.Round(totalDeskSec / 60.0);
            int totalGazeMin = (int)Math.Round(totalGazeSec / 60.0);

            string headline;
            string subline;
            if (maxSitMin >= 45)
            {
                headline = $"这周最投入的一段连坐了 {maxSitMin} 分钟";
                subline = !string.IsNullOrEmpty(topApp)
                    ? $"多在「{topApp}」里忘我 · 共松手回血 {genuineBreaks} 次"
                    : $"共松手回血 {genuineBreaks} 次 · 拆开看看这周的身体节律";
            }
            else if (totalGazeMin >= 20)
            {
                headline = $"这周静看屏幕思考了 {totalGazeMin} 分钟";
                subline = $"桌前共陪伴 {Math.Max(1, totalDeskMin)} 分钟 · 起身与松手回血 {genuineBreaks} 次";
            }
            else if (genuineBreaks >= 2)
            {
                headline = $"这周已陪你松手回血 {genuineBreaks} 次（离座 {awaySeals} 次）";
                subline = !string.IsNullOrEmpty(topApp)
                    ? $"常驻「{topApp}」等应用共 {Math.Max(1, totalDeskMin)} 分钟"
                    : $"桌前累计陪伴 {Math.Max(1, totalDeskMin)} 分钟 · 翻翻身体节律吧";
            }
            else
            {
                headline = $"这周已安静陪伴桌前 {Math.Max(1, totalDeskMin)} 分钟";
                subline = "周末小精灵捎来一封节律小信笺，有空再翻阅就好";
            }

            return new JObject
            {
                ["weekKey"] = IsoWeekKey(now),
                ["kicker"] = isPreview ? "周末节律小信笺 · 彩蛋预览" : "周末节律小信笺",
                ["headline"] = headline,
                ["subline"] = subline,
                ["theme"] = theme,
                ["natureStyle"] = natureStyle,
                ["isPreview"] = isPreview
            };
        }

        public string CheckShouldTriggerWeeklyPostcard(SensorReading sensor, JObject snapshot)
        {
            string phase = snapshot.Value<string>("phase") ?? "working";
            bool avoiding = snapshot.Value<bool?>("avoiding") ?? false;
            bool dnd = snapshot.Value<bool?>("dndActive") ?? false;
            bool idlePaused = snapshot.Value<bool?>("idlePaused") ?? false;
            double workElapsed = snapshot.Value<double?>("workElapsedSec") ?? 0;
            double minIdle = Math.Min(sensor.SecondsSinceLastKey, sensor.SecondsSinceLastMouse);

            if (phase != "working" || avoiding || dnd || idlePaused || sensor.IsLockedOrAsleep ||
                sensor.IsMeetingActive || minIdle >= 25.0 || workElapsed < 90.0)
            {
                return null;
            }

            DateTime now = DateTime.Now;
            bool isWeekendWin =
                (now.DayOfWeek == DayOfWeek.Friday && ((now.Hour > 16 || (now.Hour == 16 && now.Minute >= 30)) && now.Hour < 22)) ||
                ((now.DayOfWeek == DayOfWeek.Saturday || now.DayOfWeek == DayOfWeek.Sunday) && now.Hour >= 10 && now.Hour < 22);
            if (!isWeekendWin) return null;

            string wk = IsoWeekKey(now);
            if (_store.LastWeeklyDigestKey == wk) return null;

            double weeklyDesk = 0;
            foreach (var k in RecentDayKeys(7, now))
            {
                if (_store.Days.TryGetValue(k, out var rec) && rec != null)
                {
                    weeklyDesk += rec.Hourly.Sum(h => h.ActiveInputSec + h.PassiveGazeSec + h.MeetingSec);
                }
            }
            if (weeklyDesk < 25.0 * 60.0) return null;

            _store.LastWeeklyDigestKey = wk;
            _dirty = true;
            FlushNow();
            return BuildWeeklyPostcardPayload(snapshot, false).ToString(Formatting.None);
        }

        public string ExportPostcardPreviewJson(JObject snapshot) =>
            BuildWeeklyPostcardPayload(snapshot, true).ToString(Formatting.None);

        public string ExportInsightsJson(JObject snapshot, SensorReading sensor)
        {
            FlushNow();
            DateTime now = DateTime.Now;
            string todayKey = now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var dayKeySet = new HashSet<string>(_store.Days.Keys.Where(k => string.CompareOrdinal(k, todayKey) <= 0));
            foreach (var k in RecentDayKeys(7, now)) dayKeySet.Add(k);
            var sortedDayKeys = dayKeySet.OrderBy(x => x, StringComparer.Ordinal).ToList();
            var records = new List<DailyRecord>();
            var appScores = new Dictionary<string, (double Score, string Path)>();

            foreach (var k in sortedDayKeys)
            {
                var rec = _store.Days.TryGetValue(k, out var found) && found != null
                    ? found
                    : new DailyRecord { DayKey = k };
                records.Add(rec);
                foreach (var kv in rec.Apps)
                {
                    if (IgnoredIds.Contains(kv.Key)) continue;
                    double s = kv.Value.ActiveSec + kv.Value.GazeSec + kv.Value.MeetingSec;
                    double prev = appScores.TryGetValue(kv.Key, out var ex) ? ex.Score : 0;
                    string path = !string.IsNullOrEmpty(kv.Value.ExePath) ? kv.Value.ExePath : ex.Path;
                    appScores[kv.Key] = (prev + s, path);
                }
            }

            var icons = new Dictionary<string, string>();
            foreach (var kv in appScores.OrderByDescending(x => x.Value.Score).Take(28))
            {
                string url = IconDataUrl(kv.Key, kv.Value.Path);
                if (!string.IsNullOrEmpty(url)) icons[kv.Key] = url;
            }

            var payload = new JObject
            {
                ["todayKey"] = todayKey,
                ["days"] = JArray.FromObject(records),
                ["appIcons"] = JObject.FromObject(icons),
                ["ignoredBundleIds"] = JArray.FromObject(IgnoredIds.ToArray()),
                ["settings"] = snapshot["settings"] ?? new JObject(),
                ["activeNatureStyle"] = snapshot["activeNatureStyle"] ?? "sunlight",
                ["labStatus"] = new JObject
                {
                    ["platform"] = "windows",
                    ["headSupported"] = false,
                    ["headPostureEnabled"] = false,
                    ["accessibilityEnabled"] = false,
                    ["hasExternalKeyboard"] = sensor?.HasExternalKeyboard ?? false,
                    ["isPureLaptopPosture"] = sensor?.IsPureLaptopPosture ?? false
                },
                ["postcardDigest"] = BuildWeeklyPostcardPayload(snapshot, false)
            };
            return payload.ToString(Formatting.None);
        }
    }
}
