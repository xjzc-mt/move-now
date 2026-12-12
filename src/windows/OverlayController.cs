using System;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class OverlayForm : Form
    {
        private readonly bool _nonActivating;
        private bool _clickThrough;
        public Action OnEscapePressed { get; set; }

        public OverlayForm(bool nonActivating, bool clickThrough, bool roundedCorners)
        {
            _nonActivating = nonActivating;
            _clickThrough = clickThrough;

            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            TopMost = true;
            BackColor = Color.Black;
            KeyPreview = !nonActivating && !clickThrough;

            HandleCreated += (_, __) =>
            {
                DwmHelper.ApplyFrostedBackdrop(Handle, roundedCorners);
            };
        }

        protected override bool ShowWithoutActivation => _nonActivating || _clickThrough;

        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ExStyle |= NativeMethods.WS_EX_TOOLWINDOW;
                if (_nonActivating) cp.ExStyle |= NativeMethods.WS_EX_NOACTIVATE;
                if (_clickThrough) cp.ExStyle |= NativeMethods.WS_EX_TRANSPARENT | NativeMethods.WS_EX_LAYERED;
                return cp;
            }
        }

        public void SetClickThrough(bool enabled)
        {
            if (_clickThrough == enabled) return;
            _clickThrough = enabled;
            if (IsHandleCreated)
            {
                int ex = NativeMethods.GetWindowLong(Handle, NativeMethods.GWL_EXSTYLE);
                if (enabled) ex |= (NativeMethods.WS_EX_TRANSPARENT | NativeMethods.WS_EX_LAYERED);
                else ex &= ~NativeMethods.WS_EX_TRANSPARENT;
                NativeMethods.SetWindowLong(Handle, NativeMethods.GWL_EXSTYLE, ex);
            }
        }

        protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        {
            if (keyData == Keys.Escape && OnEscapePressed != null)
            {
                OnEscapePressed.Invoke();
                return true;
            }
            return base.ProcessCmdKey(ref msg, keyData);
        }
    }

    internal sealed class OverlayController : IDisposable
    {
        private readonly IWebBridgeDelegate _bridgeDelegate;
        private readonly Random _rng = new Random();

        private readonly List<OverlayForm> _windows = new List<OverlayForm>();
        private readonly List<WebViewHost> _hosts = new List<WebViewHost>();
        private readonly List<OverlayForm> _toastWindows = new List<OverlayForm>();
        private readonly List<WebViewHost> _toastHosts = new List<WebViewHost>();

        private OverlayForm _postcardWindow;
        private WebViewHost _postcardHost;

        private IntPtr _previousForegroundHwnd = IntPtr.Zero;
        private readonly SynchronizationContext _uiCtx;
        private string _activePresentationKey;
        private string _lastPhase = "working";
        private bool _lastQuietSealPending;
        private string _lastSnapshotJson;
        private DateTime _lastTopMostAssertUtc = DateTime.MinValue;
        private bool _displayEventsAttached;
        private uint _worldSeed;
        private long _worldOriginMs;

        public Action OnEscKey { get; set; }

        public bool HasAnyVisibleWindow =>
            _windows.Count > 0 || _toastWindows.Count > 0 || _postcardWindow != null;

        public OverlayController(IWebBridgeDelegate bridgeDelegate)
        {
            _bridgeDelegate = bridgeDelegate;
            _uiCtx = SynchronizationContext.Current;
            _worldSeed = (uint)_rng.Next(1, int.MaxValue);
            _worldOriginMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            try
            {
                SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
                _displayEventsAttached = true;
            }
            catch
            {
                _displayEventsAttached = false;
            }
        }

        private void OnDisplaySettingsChanged(object sender, EventArgs e)
        {
            Action rebuild = () =>
            {
                if (_activePresentationKey != null && !string.IsNullOrEmpty(_lastSnapshotJson))
                {
                    RebuildWindows(_activePresentationKey, _lastSnapshotJson, keepWorldClock: true);
                }
            };
            if (_uiCtx != null) _uiCtx.Post(_ => rebuild(), null);
            else rebuild();
        }

        public void EnsureProtectedOverlayVisible()
        {
            if (_activePresentationKey != "break:fullscreen" || (_lastPhase != "resting" && _lastPhase != "sealed"))
            {
                return;
            }
            foreach (var w in _windows)
            {
                if (w == null || w.IsDisposed) continue;
                if (w.WindowState == FormWindowState.Minimized)
                {
                    w.WindowState = FormWindowState.Normal;
                }
                if (!w.Visible)
                {
                    w.Show();
                }
                if (w.IsHandleCreated)
                {
                    NativeMethods.SetWindowPos(
                        w.Handle,
                        NativeMethods.HWND_TOPMOST,
                        0, 0, 0, 0,
                        NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE | NativeMethods.SWP_NOACTIVATE | NativeMethods.SWP_SHOWWINDOW
                    );
                }
            }
        }

        public void Update(JObject snapshot, string snapshotJson)
        {
            _lastSnapshotJson = snapshotJson;
            string phase = snapshot.Value<string>("phase") ?? "working";
            string mode = snapshot.Value<string>("presentationMode") ?? "fullscreen";
            bool quietPending = snapshot.Value<bool?>("quietSealPending") ?? false;
            string toastMsg = snapshot.Value<string>("toastMessage");
            string prevPhase = _lastPhase;
            bool prevQuietPending = _lastQuietSealPending;
            _lastPhase = phase;
            _lastQuietSealPending = quietPending;

            if (!string.IsNullOrEmpty(toastMsg))
            {
                ShowToast(snapshotJson);
            }
            else
            {
                HideToast();
            }

            string desiredKey = null;
            if (phase == "pre_alert") desiredKey = "pre_alert";
            else if (phase == "sealed") desiredKey = "break:fullscreen";
            else if (phase == "resting") desiredKey = "break:" + mode;

            if (desiredKey == null)
            {
                if (_activePresentationKey != null)
                {
                    HideAll(restoreFocus: true, peakEndFade: false, wakeSeal: false, fastDismiss: true);
                }
                return;
            }

            HideWeeklyPostcard(immediate: true);

            if (desiredKey != _activePresentationKey)
            {
                RebuildWindows(desiredKey, snapshotJson, keepWorldClock: false, gentleSealFade: quietPending);
            }
            else
            {
                if (phase == "sealed" && prevPhase != "sealed")
                {
                    _worldSeed = (uint)_rng.Next(1, int.MaxValue);
                    _worldOriginMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                    foreach (var h in _hosts) h.SyncWorldEpoch(_worldSeed, _worldOriginMs);
                }
                if (prevQuietPending && !quietPending && phase == "sealed")
                {
                    foreach (var w in _windows)
                    {
                        if (w != null && !w.IsDisposed) w.SetClickThrough(false);
                    }
                }
                foreach (var h in _hosts) h.PushSnapshotJson(snapshotJson);
                if (_activePresentationKey == "break:fullscreen" &&
                    (phase == "resting" || phase == "sealed") &&
                    (DateTime.UtcNow - _lastTopMostAssertUtc).TotalSeconds >= 2.0)
                {
                    _lastTopMostAssertUtc = DateTime.UtcNow;
                    EnsureProtectedOverlayVisible();
                }
            }
        }

        public void HideAll(
            bool restoreFocus,
            bool peakEndFade,
            bool wakeSeal,
            bool cancelGentleSeal = false,
            bool fastDismiss = false
        )
        {
            _activePresentationKey = null;
            _lastQuietSealPending = false;
            var curWindows = _windows.ToList();
            var curHosts = _hosts.ToList();
            IntPtr hwndRestore = _previousForegroundHwnd;
            if (restoreFocus) _previousForegroundHwnd = IntPtr.Zero;

            _windows.Clear();
            _hosts.Clear();
            if (curWindows.Count == 0) return;

            foreach (var w in curWindows)
            {
                if (w != null) w.Tag = "hiding";
            }

            if (restoreFocus && hwndRestore != IntPtr.Zero && NativeMethods.IsWindow(hwndRestore))
            {
                NativeMethods.SetForegroundWindow(hwndRestore);
            }

            if (fastDismiss)
            {
                DisposeFormsAndHosts(curWindows, curHosts);
                return;
            }

            if (cancelGentleSeal)
            {
                FadeOutAndDispose(curWindows, curHosts, fastCancel: true);
                return;
            }

            if (peakEndFade || wakeSeal)
            {
                if (wakeSeal)
                {
                    foreach (var h in curHosts) h.StartThaw();
                }
                FadeOutAndDispose(curWindows, curHosts, fastCancel: true);
            }
            else
            {
                DisposeFormsAndHosts(curWindows, curHosts);
            }
        }

        private void RebuildWindows(string key, string snapshotJson, bool keepWorldClock, bool gentleSealFade = false)
        {
            DisposeFormsAndHosts(_windows.ToList(), _hosts.ToList());
            _windows.Clear();
            _hosts.Clear();

            _activePresentationKey = key;
            var screens = Screen.AllScreens;
            if (screens.Length == 0) return;
            var mainScreen = Screen.PrimaryScreen ?? screens[0];

            if (!keepWorldClock)
            {
                _worldSeed = (uint)_rng.Next(1, int.MaxValue);
                _worldOriginMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            }

            if (key == "pre_alert")
            {
                var wa = mainScreen.WorkingArea;
                int w = 516;
                int h = 54;
                var form = new OverlayForm(nonActivating: true, clickThrough: false, roundedCorners: true)
                {
                    Bounds = new Rectangle(wa.Left + (wa.Width - w) / 2, wa.Top + 16, w, h)
                };
                var host = AttachWebView(form, "?role=pre_alert", snapshotJson);
                _windows.Add(form);
                _hosts.Add(host);
                FadeIn(form);
                return;
            }

            if (key == "break:corner_card")
            {
                var wa = mainScreen.WorkingArea;
                int w = 348;
                int h = 152;
                var form = new OverlayForm(nonActivating: true, clickThrough: false, roundedCorners: true)
                {
                    Bounds = new Rectangle(wa.Right - w - 20, wa.Bottom - h - 20, w, h)
                };
                var host = AttachWebView(form, "?role=corner_card", snapshotJson);
                _windows.Add(form);
                _hosts.Add(host);
                FadeIn(form);
                return;
            }

            if (key == "break:edge_glow")
            {
                foreach (var sc in screens)
                {
                    var frameForm = new OverlayForm(nonActivating: true, clickThrough: true, roundedCorners: false)
                    {
                        Bounds = sc.Bounds
                    };
                    var frameHost = AttachWebView(frameForm, "?role=edge_frame", snapshotJson);
                    _windows.Add(frameForm);
                    _hosts.Add(frameHost);
                    FadeIn(frameForm);

                    if (sc == mainScreen)
                    {
                        var wa = sc.WorkingArea;
                        int pw = 440;
                        int ph = 56;
                        var pillForm = new OverlayForm(nonActivating: true, clickThrough: false, roundedCorners: true)
                        {
                            Bounds = new Rectangle(wa.Left + (wa.Width - pw) / 2, wa.Bottom - ph - 26, pw, ph)
                        };
                        var pillHost = AttachWebView(pillForm, "?role=edge_pill", snapshotJson);
                        _windows.Add(pillForm);
                        _hosts.Add(pillHost);
                        FadeIn(pillForm);
                    }
                }
                return;
            }

            // Fullscreen & Stage-2 Sealed Mode across all monitors
            IntPtr fg = NativeMethods.GetForegroundWindow();
            if (fg != IntPtr.Zero) _previousForegroundHwnd = fg;

            int minX = screens.Min(s => s.Bounds.Left);
            int maxX = screens.Max(s => s.Bounds.Right);
            int minY = screens.Min(s => s.Bounds.Top);
            int maxY = screens.Max(s => s.Bounds.Bottom);
            int worldW = Math.Max(1, maxX - minX);
            int worldH = Math.Max(1, maxY - minY);

            string screensJoined = string.Join(",", screens.Select(sc =>
            {
                int vx = sc.Bounds.Left - minX;
                int vy = sc.Bounds.Top - minY;
                int vw = Math.Max(1, sc.Bounds.Width);
                int vh = Math.Max(1, sc.Bounds.Height);
                int p = (sc == mainScreen) ? 1 : 0;
                return $"{vx}_{vy}_{vw}_{vh}_{p}";
            }));

            foreach (var sc in screens)
            {
                bool isPrimary = (sc == mainScreen);
                int vx = sc.Bounds.Left - minX;
                int vy = sc.Bounds.Top - minY;
                int vw = Math.Max(1, sc.Bounds.Width);
                int vh = Math.Max(1, sc.Bounds.Height);

                var form = new OverlayForm(nonActivating: gentleSealFade || !isPrimary, clickThrough: gentleSealFade, roundedCorners: false)
                {
                    Bounds = sc.Bounds,
                    OnEscapePressed = () => OnEscKey?.Invoke()
                };

                string query = $"?role=fullscreen&primary={(isPrimary ? 1 : 0)}&vx={vx}&vy={vy}&vw={vw}&vh={vh}&ww={worldW}&wh={worldH}&seed={_worldSeed}&t0={_worldOriginMs}&screens={Uri.EscapeDataString(screensJoined)}";
                string vpJson = JsonConvert.SerializeObject(new
                {
                    isPrimary,
                    vx,
                    vy,
                    vw,
                    vh,
                    ww = worldW,
                    wh = worldH,
                    seed = _worldSeed,
                    originMs = _worldOriginMs,
                    screens = screensJoined
                });

                var host = AttachWebView(form, query, snapshotJson);
                host.PushViewportConfigJson(vpJson);
                _windows.Add(form);
                _hosts.Add(host);

                form.Opacity = 0;
                form.Show();
                if (isPrimary && !gentleSealFade) form.Activate();
                FadeIn(form, gentleSlow: gentleSealFade);
            }
        }

        private WebViewHost AttachWebView(Form form, string query, string snapshotJson)
        {
            var host = new WebViewHost("overlay", query, _bridgeDelegate);
            form.Controls.Add(host.Control);
            host.PushSnapshotJson(snapshotJson);
            return host;
        }

        private void ShowToast(string snapshotJson)
        {
            if (_toastWindows.Count > 0)
            {
                foreach (var toastHost in _toastHosts) toastHost.PushSnapshotJson(snapshotJson);
                return;
            }
            var main = Screen.PrimaryScreen ?? Screen.AllScreens.FirstOrDefault();
            if (main == null) return;
            var wa = main.WorkingArea;
            int w = 410;
            int h = 46;
            var form = new OverlayForm(nonActivating: true, clickThrough: true, roundedCorners: true)
            {
                Bounds = new Rectangle(wa.Left + (wa.Width - w) / 2, wa.Top + 18, w, h)
            };
            var host = AttachWebView(form, "?role=toast", snapshotJson);
            _toastWindows.Add(form);
            _toastHosts.Add(host);
            FadeIn(form);
        }

        private void HideToast()
        {
            if (_toastWindows.Count == 0) return;
            var wins = _toastWindows.ToList();
            var hosts = _toastHosts.ToList();
            _toastWindows.Clear();
            _toastHosts.Clear();
            FadeOutAndDispose(wins, hosts);
        }

        public void ShowWeeklyPostcard(string snapshotJson, string postcardJson)
        {
            HideWeeklyPostcard(immediate: true);
            if (_activePresentationKey != null) return;
            var main = Screen.PrimaryScreen ?? Screen.AllScreens.FirstOrDefault();
            if (main == null) return;
            var wa = main.WorkingArea;
            int w = 432;
            int h = 228;
            var form = new OverlayForm(nonActivating: true, clickThrough: false, roundedCorners: true)
            {
                Bounds = new Rectangle(wa.Right - w, wa.Bottom - h - 18, w, h)
            };
            var host = AttachWebView(form, "?role=weekly_postcard", snapshotJson);
            host.PushPostcardJson(postcardJson);
            _postcardWindow = form;
            _postcardHost = host;
            form.Opacity = 1.0;
            form.Show();
        }

        public void HideWeeklyPostcard(bool immediate)
        {
            if (_postcardWindow == null) return;
            var w = _postcardWindow;
            var h = _postcardHost;
            _postcardWindow = null;
            _postcardHost = null;
            if (immediate)
            {
                DisposeFormsAndHosts(new List<OverlayForm> { w }, new List<WebViewHost> { h });
            }
            else
            {
                FadeOutAndDispose(new List<OverlayForm> { w }, new List<WebViewHost> { h });
            }
        }

        private static void FadeIn(Form form, bool gentleSlow = false)
        {
            form.Opacity = 0.0;
            if (!form.Visible) form.Show();
            if (gentleSlow)
            {
                var sw = System.Diagnostics.Stopwatch.StartNew();
                var slowTimer = new System.Windows.Forms.Timer { Interval = 32 };
                slowTimer.Tick += (_, __) =>
                {
                    if (form.IsDisposed || (form.Tag as string) == "hiding")
                    {
                        slowTimer.Stop();
                        slowTimer.Dispose();
                        return;
                    }
                    double u = Math.Min(1.0, sw.Elapsed.TotalSeconds / 6.0);
                    if (u >= 1.0)
                    {
                        form.Opacity = 1.0;
                        slowTimer.Stop();
                        slowTimer.Dispose();
                    }
                    else
                    {
                        form.Opacity = u * u;
                    }
                };
                slowTimer.Start();
                return;
            }
            var timer = new System.Windows.Forms.Timer { Interval = 16 };
            double step = 0;
            timer.Tick += (_, __) =>
            {
                if (form.IsDisposed || (form.Tag as string) == "hiding")
                {
                    timer.Stop();
                    timer.Dispose();
                    return;
                }
                step += 0.08;
                if (step >= 1.0)
                {
                    form.Opacity = 1.0;
                    timer.Stop();
                    timer.Dispose();
                }
                else
                {
                    form.Opacity = step;
                }
            };
            timer.Start();
        }

        private static void FadeOutAndDispose(List<OverlayForm> wins, List<WebViewHost> hosts, bool fastCancel = false)
        {
            var timer = new System.Windows.Forms.Timer { Interval = 16 };
            double startMax = 0.0;
            foreach (var w in wins)
            {
                if (w != null && !w.IsDisposed && w.Opacity > startMax) startMax = w.Opacity;
            }
            double opacity = startMax > 0.02 ? startMax : 1.0;
            double delta = fastCancel ? Math.Max(0.05, opacity / 12.0) : 0.04;
            timer.Tick += (_, __) =>
            {
                opacity -= delta;
                if (opacity <= 0.02)
                {
                    timer.Stop();
                    timer.Dispose();
                    DisposeFormsAndHosts(wins, hosts);
                    return;
                }
                foreach (var w in wins)
                {
                    if (!w.IsDisposed) w.Opacity = Math.Min(w.Opacity, opacity);
                }
            };
            timer.Start();
        }

        private static void DisposeFormsAndHosts(List<OverlayForm> wins, List<WebViewHost> hosts)
        {
            foreach (var h in hosts)
            {
                try { h?.Dispose(); } catch { }
            }
            foreach (var w in wins)
            {
                try
                {
                    if (w != null && !w.IsDisposed)
                    {
                        w.Hide();
                        w.Dispose();
                    }
                }
                catch { }
            }
        }

        public void Dispose()
        {
            if (_displayEventsAttached)
            {
                try { SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged; } catch { }
                _displayEventsAttached = false;
            }
            HideAll(restoreFocus: false, peakEndFade: false, wakeSeal: false);
            HideToast();
            HideWeeklyPostcard(immediate: true);
        }
    }
}
