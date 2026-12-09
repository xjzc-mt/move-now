using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;

namespace MoveNow.Windows
{
    internal sealed class SensorReading
    {
        public double DtSec { get; set; }
        public double SecondsSinceLastKey { get; set; }
        public double SecondsSinceLastMouse { get; set; }
        public double SecondsSinceLastModifier { get; set; }
        public double SecondsSinceLastClick { get; set; }
        public double SecondsSinceLastDrag { get; set; }
        public double SecondsSinceLastScroll { get; set; }
        public double MouseDeltaPx { get; set; }
        public bool IsMirroring { get; set; }
        public bool IsFullscreenPresentation { get; set; }
        public bool IsMeetingActive { get; set; }
        public bool IsMicActive { get; set; }
        public bool IsCameraActive { get; set; }
        public bool IsSpeakerActive { get; set; }
        public bool IsBluetoothAudioActive { get; set; }
        public string AvoidingApp { get; set; }
        public string FrontAppBundleId { get; set; }
        public string FrontAppName { get; set; }
        public string FrontExePath { get; set; }
        public string DisplayTopology { get; set; }
        public string CursorScreenId { get; set; }
        public string CursorScreenName { get; set; }
        public bool CursorScreenBuiltin { get; set; }
        public bool CursorScreenPrimary { get; set; }
        public bool CursorScreenPortrait { get; set; }
        public string CursorScreenRole { get; set; }
        public double CursorScreenRelX { get; set; }
        public double CursorScreenRelY { get; set; }
        public double CursorScreenRelW { get; set; }
        public double CursorScreenRelH { get; set; }
        public bool HasExternalKeyboard { get; set; }
        public bool IsPureLaptopPosture { get; set; }
        public bool IsLockedOrAsleep { get; set; }
        public bool OnBattery { get; set; }
        public int BatteryPercent { get; set; }
        public bool LowPowerMode { get; set; }
        public string DayKey { get; set; }

        public Dictionary<string, object> ToEngineDictionary()
        {
            return new Dictionary<string, object>
            {
                { "dtSec", DtSec },
                { "secondsSinceLastKey", SecondsSinceLastKey },
                { "secondsSinceLastMouse", SecondsSinceLastMouse },
                { "secondsSinceLastClick", SecondsSinceLastClick },
                { "secondsSinceLastScroll", SecondsSinceLastScroll },
                { "mouseDeltaPx", MouseDeltaPx },
                { "isMirroring", IsMirroring },
                { "isFullscreenPresentation", IsFullscreenPresentation },
                { "isMeetingActive", IsMeetingActive },
                { "isLockedOrAsleep", IsLockedOrAsleep },
                { "onBattery", OnBattery },
                { "batteryPercent", BatteryPercent },
                { "lowPowerMode", LowPowerMode },
                { "dayKey", DayKey }
            };
        }
    }

    internal sealed class ActivityMonitor : IDisposable
    {
        private readonly Stopwatch _clock = Stopwatch.StartNew();
        private double _lastTickSec;
        private double _lastHardwarePollSec = -10.0;
        private Point _lastCursor;

        private double _lastKeySec = -9999;
        private double _lastModifierSec = -9999;
        private double _lastMouseMoveSec = -9999;
        private double _lastClickSec = -9999;
        private double _lastDragSec = -9999;
        private double _displayChangeQuietUntilSec = -10.0;

        private bool _cachedMicActive;
        private bool _cachedCamActive;
        private bool _isLocked;
        private bool _isAsleep;
        private bool _eventsAttached;

        private readonly Dictionary<int, (string Id, string Name, string Path, double CachedAt)> _procCache =
            new Dictionary<int, (string, string, string, double)>();
        private readonly int _myPid = Process.GetCurrentProcess().Id;

        private static readonly HashSet<string> ShellClasses = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Windows.UI.Core.CoreWindow"
        };

        public ActivityMonitor(bool attachSystemEvents = true)
        {
            _lastTickSec = _clock.Elapsed.TotalSeconds;
            if (NativeMethods.GetCursorPos(out var pt))
            {
                _lastCursor = new Point(pt.X, pt.Y);
            }
            if (attachSystemEvents)
            {
                try
                {
                    SystemEvents.SessionSwitch += OnSessionSwitch;
                    SystemEvents.PowerModeChanged += OnPowerModeChanged;
                    SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
                    _eventsAttached = true;
                }
                catch
                {
                    _eventsAttached = false;
                }
            }
        }

        private void OnSessionSwitch(object sender, SessionSwitchEventArgs e)
        {
            if (e.Reason == SessionSwitchReason.SessionLock)
            {
                _isLocked = true;
            }
            else if (e.Reason == SessionSwitchReason.SessionUnlock)
            {
                _isLocked = false;
                _lastTickSec = _clock.Elapsed.TotalSeconds;
            }
        }

        private void OnPowerModeChanged(object sender, PowerModeChangedEventArgs e)
        {
            if (e.Mode == PowerModes.Suspend)
            {
                _isAsleep = true;
            }
            else if (e.Mode == PowerModes.Resume)
            {
                _isAsleep = false;
                _lastTickSec = _clock.Elapsed.TotalSeconds;
            }
        }

        private void OnDisplaySettingsChanged(object sender, EventArgs e)
        {
            _displayChangeQuietUntilSec = _clock.Elapsed.TotalSeconds + 1.5;
        }

        public SensorReading Sample()
        {
            double now = _clock.Elapsed.TotalSeconds;
            double dt = Math.Max(0.05, Math.Min(300.0, now - _lastTickSec));
            _lastTickSec = now;

            // OS-wide input idle (zero permissions)
            double osIdleSec = QueryOsIdleSeconds();
            if (osIdleSec < 0.7 && _isLocked)
            {
                _isLocked = false;
            }
            if (osIdleSec < 1.5 && _isAsleep)
            {
                _isAsleep = false;
            }

            NativeMethods.GetCursorPos(out var curPt);
            double dx = curPt.X - _lastCursor.X;
            double dy = curPt.Y - _lastCursor.Y;
            double rawMouseDelta = Math.Sqrt(dx * dx + dy * dy);
            _lastCursor = new Point(curPt.X, curPt.Y);
            bool inDisplayQuietWindow = now < _displayChangeQuietUntilSec;
            double mouseDelta = (inDisplayQuietWindow || osIdleSec >= 2.0) ? 0.0 : rawMouseDelta;

            if (mouseDelta >= 1.5 && osIdleSec < 2.0)
            {
                _lastMouseMoveSec = now;
            }

            bool leftDown = IsVkDown(0x01);
            bool rightDown = IsVkDown(0x02);
            bool midDown = IsVkDown(0x04);
            if (leftDown || rightDown || midDown)
            {
                _lastClickSec = now;
                _lastMouseMoveSec = now;
                if (leftDown && mouseDelta >= 2.0)
                {
                    _lastDragSec = now;
                }
            }

            if (IsAnyModifierDown())
            {
                _lastModifierSec = now;
                _lastKeySec = now;
            }
            else if (IsAnyKeyboardKeyDown())
            {
                _lastKeySec = now;
            }
            else if (osIdleSec < 0.8 && mouseDelta < 1.0 && !leftDown && !rightDown)
            {
                // OS registered input without mouse change -> keyboard tap occurred between polls
                _lastKeySec = now - osIdleSec;
            }

            double keyIdle = Math.Max(osIdleSec, Math.Max(0, now - _lastKeySec));
            // If user just typed (osIdle < 1.0) and we tagged _lastKeySec, honor recent key
            if ((now - _lastKeySec) < keyIdle)
            {
                keyIdle = Math.Max(0, now - _lastKeySec);
            }
            double modIdle = Math.Max(osIdleSec, Math.Max(0, now - _lastModifierSec));
            double clickIdle = Math.Max(osIdleSec, Math.Max(0, now - _lastClickSec));
            double dragIdle = Math.Max(0, now - _lastDragSec);
            double mouseIdle = Math.Min(osIdleSec, Math.Max(0, now - Math.Max(_lastMouseMoveSec, _lastClickSec)));
            if (osIdleSec > 10.0)
            {
                keyIdle = osIdleSec;
                mouseIdle = osIdleSec;
            }

            if (now - _lastHardwarePollSec >= 2.0)
            {
                _lastHardwarePollSec = now;
                _cachedMicActive = IsCapabilityActive(@"Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone");
                _cachedCamActive = IsCapabilityActive(@"Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\webcam");
            }

            bool meetingActive = _cachedMicActive || _cachedCamActive;
            var front = SampleForegroundApp(now);
            bool mirroring = DetectMirroring();
            string fsApp = DetectFullscreenPresentation(front.Id, front.Name);
            bool fullscreen = !string.IsNullOrEmpty(fsApp);
            var power = SamplePowerState();
            var screenGeo = SampleScreenGeometry(_lastCursor);
            bool pureLaptop = Screen.AllScreens.Length == 1 && power.HasBattery;

            string avoidLabel = mirroring
                ? "mirroring"
                : (fullscreen ? fsApp : (meetingActive ? ("meeting:" + front.Name) : null));

            return new SensorReading
            {
                DtSec = dt,
                SecondsSinceLastKey = keyIdle,
                SecondsSinceLastMouse = mouseIdle,
                SecondsSinceLastModifier = modIdle,
                SecondsSinceLastClick = clickIdle,
                SecondsSinceLastDrag = dragIdle,
                SecondsSinceLastScroll = 9999,
                MouseDeltaPx = mouseDelta,
                IsMirroring = mirroring,
                IsFullscreenPresentation = fullscreen,
                IsMeetingActive = meetingActive,
                IsMicActive = _cachedMicActive,
                IsCameraActive = _cachedCamActive,
                IsSpeakerActive = false,
                IsBluetoothAudioActive = false,
                AvoidingApp = avoidLabel,
                FrontAppBundleId = front.Id,
                FrontAppName = front.Name,
                FrontExePath = front.Path,
                DisplayTopology = screenGeo.Topology,
                CursorScreenId = screenGeo.Id,
                CursorScreenName = screenGeo.Name,
                CursorScreenBuiltin = pureLaptop,
                CursorScreenPrimary = screenGeo.IsPrimary,
                CursorScreenPortrait = screenGeo.IsPortrait,
                CursorScreenRole = screenGeo.Role,
                CursorScreenRelX = screenGeo.RelX,
                CursorScreenRelY = screenGeo.RelY,
                CursorScreenRelW = screenGeo.RelW,
                CursorScreenRelH = screenGeo.RelH,
                HasExternalKeyboard = !pureLaptop,
                IsPureLaptopPosture = pureLaptop,
                IsLockedOrAsleep = _isLocked || _isAsleep,
                OnBattery = power.OnBattery,
                BatteryPercent = power.BatteryPercent,
                LowPowerMode = power.LowPowerMode,
                DayKey = DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
            };
        }

        public bool HasGenuineSealedWakeInput()
        {
            double osIdle = QueryOsIdleSeconds();
            if (osIdle >= 1.8) return false;
            if (IsVkDown(0x01) || IsVkDown(0x02) || IsVkDown(0x04) || IsAnyModifierDown() || IsAnyKeyboardKeyDown())
            {
                return true;
            }
            return _clock.Elapsed.TotalSeconds >= _displayChangeQuietUntilSec;
        }

        private static double QueryOsIdleSeconds()
        {
            var lii = new NativeMethods.LASTINPUTINFO();
            lii.cbSize = (uint)System.Runtime.InteropServices.Marshal.SizeOf(typeof(NativeMethods.LASTINPUTINFO));
            if (!NativeMethods.GetLastInputInfo(ref lii))
            {
                return 0.0;
            }
            uint nowTicks = unchecked((uint)Environment.TickCount);
            uint idleMs = unchecked(nowTicks - lii.dwTime);
            return idleMs / 1000.0;
        }

        private static bool IsVkDown(int vk)
        {
            return (NativeMethods.GetAsyncKeyState(vk) & 0x8000) != 0;
        }

        private static bool IsAnyModifierDown()
        {
            return IsVkDown(0x10) || IsVkDown(0x11) || IsVkDown(0x12) || IsVkDown(0x5B) || IsVkDown(0x5C);
        }

        private static bool IsAnyKeyboardKeyDown()
        {
            // Scan core typing keys (Back/Tab/Enter/Space/Digits/Letters/OEM)
            if (IsVkDown(0x08) || IsVkDown(0x09) || IsVkDown(0x0D) || IsVkDown(0x20)) return true;
            for (int vk = 0x30; vk <= 0x5A; vk++)
            {
                if (IsVkDown(vk)) return true;
            }
            for (int vk = 0xBA; vk <= 0xE2; vk++)
            {
                if (IsVkDown(vk)) return true;
            }
            return false;
        }

        private (string Id, string Name, string Path) SampleForegroundApp(double now)
        {
            IntPtr hwnd = NativeMethods.GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return ("", "", "");
            NativeMethods.GetWindowThreadProcessId(hwnd, out uint rawPid);
            int pid = (int)rawPid;
            if (pid <= 0 || pid == _myPid) return ("", "", "");

            if (_procCache.TryGetValue(pid, out var cached) && (now - cached.CachedAt) < 15.0)
            {
                return (cached.Id, cached.Name, cached.Path);
            }

            try
            {
                using (var proc = Process.GetProcessById(pid))
                {
                    string procName = proc.ProcessName ?? "";
                    string exePath = "";
                    string friendly = procName;
                    try
                    {
                        exePath = proc.MainModule?.FileName ?? "";
                        if (!string.IsNullOrEmpty(exePath))
                        {
                            var info = FileVersionInfo.GetVersionInfo(exePath);
                            if (!string.IsNullOrWhiteSpace(info.FileDescription))
                            {
                                friendly = info.FileDescription.Trim();
                            }
                        }
                    }
                    catch
                    {
                        // Protected/elevated process MainModule may throw; ProcessName is still valid
                    }
                    string id = string.IsNullOrEmpty(procName) ? "" : ("win." + procName.ToLowerInvariant());
                    if (_procCache.Count > 128) _procCache.Clear();
                    _procCache[pid] = (id, friendly, exePath, now);
                    return (id, friendly, exePath);
                }
            }
            catch
            {
                return ("", "", "");
            }
        }

        private bool DetectMirroring()
        {
            var screens = Screen.AllScreens;
            if (screens.Length <= 1) return false;
            for (int i = 0; i < screens.Length; i++)
            {
                for (int j = i + 1; j < screens.Length; j++)
                {
                    if (screens[i].Bounds == screens[j].Bounds)
                    {
                        return true;
                    }
                }
            }
            return false;
        }

        private string DetectFullscreenPresentation(string frontId, string frontName)
        {
            if (NativeMethods.SHQueryUserNotificationState(out var quns) == 0)
            {
                if (quns == NativeMethods.QUERY_USER_NOTIFICATION_STATE.QUNS_RUNNING_D3D_FULL_SCREEN ||
                    quns == NativeMethods.QUERY_USER_NOTIFICATION_STATE.QUNS_PRESENTATION_MODE)
                {
                    return string.IsNullOrEmpty(frontId) ? "presentation" : frontId;
                }
            }

            IntPtr hwnd = NativeMethods.GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return null;
            NativeMethods.GetWindowThreadProcessId(hwnd, out uint pid);
            if ((int)pid == _myPid) return null;

            var sb = new StringBuilder(128);
            NativeMethods.GetClassName(hwnd, sb, sb.Capacity);
            if (ShellClasses.Contains(sb.ToString())) return null;

            if (!NativeMethods.GetWindowRect(hwnd, out var rect)) return null;
            var scr = Screen.FromHandle(hwnd).Bounds;
            bool covers = rect.Left <= scr.Left + 2 &&
                          rect.Top <= scr.Top + 2 &&
                          rect.Right >= scr.Right - 2 &&
                          rect.Bottom >= scr.Bottom - 2;
            if (!covers) return null;

            return string.IsNullOrEmpty(frontId) ? frontName : frontId;
        }

        private static bool IsCapabilityActive(string subKeyPath)
        {
            try
            {
                using (var root = Registry.CurrentUser.OpenSubKey(subKeyPath))
                {
                    if (root == null) return false;
                    if (CheckConsentSubkeys(root)) return true;
                    using (var nonPkg = root.OpenSubKey("NonPackaged"))
                    {
                        if (nonPkg != null && CheckConsentSubkeys(nonPkg)) return true;
                    }
                }
            }
            catch
            {
                // Ignore registry read issues
            }
            return false;
        }

        private static bool CheckConsentSubkeys(RegistryKey parent)
        {
            foreach (string name in parent.GetSubKeyNames())
            {
                if (string.Equals(name, "NonPackaged", StringComparison.OrdinalIgnoreCase)) continue;
                try
                {
                    using (var sub = parent.OpenSubKey(name))
                    {
                        if (sub == null) continue;
                        object val = sub.GetValue("LastUsedTimeStop");
                        if (val is long stop && stop == 0L)
                        {
                            return true;
                        }
                    }
                }
                catch
                {
                    // Skip inaccessible subkey
                }
            }
            return false;
        }

        private static (bool OnBattery, int BatteryPercent, bool LowPowerMode, bool HasBattery) SamplePowerState()
        {
            if (!NativeMethods.GetSystemPowerStatus(out var st))
            {
                return (false, 100, false, false);
            }
            bool hasBattery = st.BatteryFlag != 128 && st.BatteryFlag != 255;
            bool onBattery = st.ACLineStatus == 0;
            int pct = st.BatteryLifePercent <= 100 ? st.BatteryLifePercent : 100;
            bool lowPower = st.SystemStatusFlag == 1;
            return (onBattery, pct, lowPower, hasBattery);
        }

        private static (string Topology, string Id, string Name, bool IsPrimary, bool IsPortrait, string Role, double RelX, double RelY, double RelW, double RelH)
            SampleScreenGeometry(Point cursor)
        {
            var screens = Screen.AllScreens;
            if (screens.Length == 0)
            {
                return ("single", "0", "Display", true, false, "primary", 0, 0, 1, 1);
            }
            var main = Screen.PrimaryScreen ?? screens[0];

            string topology = "single";
            if (screens.Length > 1)
            {
                bool hasV = false;
                bool hasH = false;
                foreach (var sc in screens)
                {
                    if (sc == main) continue;
                    string r = ClassifyRole(sc, main, screens.Length);
                    if (r == "above" || r == "below" || r.StartsWith("top_") || r.StartsWith("bottom_")) hasV = true;
                    else hasH = true;
                }
                topology = (hasV && hasH) ? "hybrid_multi" : (hasV ? "vertical_stack" : "horizontal_side");
            }

            Screen active = main;
            foreach (var sc in screens)
            {
                if (sc.Bounds.Contains(cursor))
                {
                    active = sc;
                    break;
                }
            }

            var sf = active.Bounds;
            var mf = main.Bounds;
            double mw = Math.Max(1.0, mf.Width);
            double mh = Math.Max(1.0, mf.Height);
            double relX = Math.Round(((sf.Left - mf.Left) / mw) * 100.0) / 100.0;
            double relY = Math.Round(((sf.Top - mf.Top) / mh) * 100.0) / 100.0;
            double relW = Math.Round((sf.Width / mw) * 100.0) / 100.0;
            double relH = Math.Round((sf.Height / mh) * 100.0) / 100.0;
            string cleanName = (active.DeviceName ?? "Display").Replace(@"\\.\", "");
            string role = ClassifyRole(active, main, screens.Length);

            return (
                topology,
                cleanName,
                active.Primary ? "主显示器" : ("显示器 " + cleanName),
                active.Primary,
                sf.Height > sf.Width * 1.05,
                role,
                relX,
                relY,
                relW,
                relH
            );
        }

        private static string ClassifyRole(Screen sc, Screen main, int total)
        {
            if (total <= 1 || sc == main) return "primary";
            var sf = sc.Bounds;
            var mf = main.Bounds;
            int overlapX = Math.Min(sf.Right, mf.Right) - Math.Max(sf.Left, mf.Left);
            int overlapY = Math.Min(sf.Bottom, mf.Bottom) - Math.Max(sf.Top, mf.Top);
            double minW = Math.Max(1.0, Math.Min(sf.Width, mf.Width));
            double minH = Math.Max(1.0, Math.Min(sf.Height, mf.Height));

            int sfMidX = sf.Left + sf.Width / 2;
            int sfMidY = sf.Top + sf.Height / 2;
            int mfMidX = mf.Left + mf.Width / 2;
            int mfMidY = mf.Top + mf.Height / 2;

            if (sfMidY < mf.Top + 40)
            {
                if (overlapX >= minW * 0.30) return "above";
                return sfMidX < mfMidX ? "top_left" : "top_right";
            }
            if (sfMidY > mf.Bottom - 40)
            {
                if (overlapX >= minW * 0.30) return "below";
                return sfMidX < mfMidX ? "bottom_left" : "bottom_right";
            }
            if (sfMidX < mf.Left + 40)
            {
                if (overlapY >= minH * 0.30) return "left";
                return sfMidY < mfMidY ? "top_left" : "bottom_left";
            }
            if (sfMidX > mf.Right - 40)
            {
                if (overlapY >= minH * 0.30) return "right";
                return sfMidY < mfMidY ? "top_right" : "bottom_right";
            }

            int dx = sfMidX - mfMidX;
            int dy = sfMidY - mfMidY;
            return Math.Abs(dx) >= Math.Abs(dy)
                ? (dx < 0 ? "left" : "right")
                : (dy < 0 ? "above" : "below");
        }

        public void Dispose()
        {
            if (_eventsAttached)
            {
                try
                {
                    SystemEvents.SessionSwitch -= OnSessionSwitch;
                    SystemEvents.PowerModeChanged -= OnPowerModeChanged;
                    SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
                }
                catch
                {
                    // Ignore
                }
                _eventsAttached = false;
            }
        }
    }
}
