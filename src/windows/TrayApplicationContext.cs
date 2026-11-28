using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class TrayApplicationContext : ApplicationContext, IWebBridgeDelegate
    {
        private sealed class HotKeySinkForm : Form
        {
            public Action OnHotKey { get; set; }

            protected override void WndProc(ref Message m)
            {
                if (m.Msg == NativeMethods.WM_HOTKEY)
                {
                    OnHotKey?.Invoke();
                }
                base.WndProc(ref m);
            }
        }

        private sealed class UtilityForm : Form
        {
            public Action OnDeactivateClose { get; set; }

            protected override void OnDeactivate(EventArgs e)
            {
                base.OnDeactivate(e);
                OnDeactivateClose?.Invoke();
            }
        }

        private const int HotKeyId = 1;

        private readonly NotifyIcon _notifyIcon;
        private readonly HotKeySinkForm _hotKeyForm;
        private readonly ActivityMonitor _activityMonitor;
        private readonly EngineHost _engineHost;
        private readonly TelemetryRecorder _telemetryRecorder;
        private readonly OverlayController _overlayController;
        private readonly UpdateManager _updateManager;
        private readonly System.Windows.Forms.Timer _tickTimer;
        private readonly RegisteredWaitHandle _wakeWaitHandle;

        private UtilityForm _popoverForm;
        private WebViewHost _popoverHost;
        private Form _welcomeForm;
        private WebViewHost _welcomeHost;
        private Form _prefsForm;
        private WebViewHost _prefsHost;
        private Form _insightsForm;
        private WebViewHost _insightsHost;

        private SensorReading _lastSensor;
        private bool _tickBusy;
        private double _lastInsightsPushSec;
        private string _sleepAssertionMode = "none";
        private bool _lastDndState;
        private bool _lastAvoidingState;
        private readonly Stopwatch _clock = Stopwatch.StartNew();

        public TrayApplicationContext(EventWaitHandle wakeEvent)
        {
            _activityMonitor = new ActivityMonitor();
            _engineHost = new EngineHost();
            _telemetryRecorder = new TelemetryRecorder();
            _overlayController = new OverlayController(this)
            {
                OnEscKey = () => _ = HandleEscActionAsync()
            };
            _updateManager = new UpdateManager
            {
                OnStateChange = json =>
                {
                    _popoverHost?.PushUpdateStateJson(json);
                    _prefsHost?.PushUpdateStateJson(json);
                }
            };

            _notifyIcon = new NotifyIcon
            {
                Visible = true,
                Text = "MoveNow · 动一下",
                Icon = DrawTrayIcon(false, false)
            };
            _notifyIcon.MouseClick += (_, e) =>
            {
                if (e.Button == MouseButtons.Left) TogglePopover();
            };

            var menu = new ContextMenuStrip();
            menu.Items.Add("立即放松一下 (Ctrl+Alt+R)", null, (_, __) => _ = StartBreakNowAsync(false));
            menu.Items.Add("专注 / 汇报免打扰 (1 小时)", null, (_, __) => _ = ToggleDndAsync());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("健康节律洞察", null, (_, __) => ShowInsightsWindow());
            menu.Items.Add("偏好设置", null, (_, __) => ShowPreferencesWindow());
            menu.Items.Add("检查更新", null, (_, __) =>
            {
                ShowPreferencesWindow();
                _ = _updateManager.CheckForUpdatesAsync(true);
            });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("退出 MoveNow", null, (_, __) => ExitApplication());
            _notifyIcon.ContextMenuStrip = menu;

            _hotKeyForm = new HotKeySinkForm
            {
                ShowInTaskbar = false,
                FormBorderStyle = FormBorderStyle.None,
                Width = 1,
                Height = 1,
                Opacity = 0
            };
            var _ = _hotKeyForm.Handle;
            _hotKeyForm.OnHotKey = () => _ = StartBreakNowAsync(false);
            NativeMethods.RegisterHotKey(
                _hotKeyForm.Handle,
                HotKeyId,
                NativeMethods.MOD_CONTROL | NativeMethods.MOD_ALT | NativeMethods.MOD_NOREPEAT,
                (uint)Keys.R
            );

            _wakeWaitHandle = ThreadPool.RegisterWaitForSingleObject(
                wakeEvent,
                (_, __) =>
                {
                    if (!_hotKeyForm.IsDisposed)
                    {
                        _hotKeyForm.BeginInvoke(new Action(TogglePopover));
                    }
                },
                null,
                -1,
                false
            );

            _tickTimer = new System.Windows.Forms.Timer { Interval = 500 };
            _tickTimer.Tick += (_, __) => _ = PerformTickAsync();

            _ = BootstrapAsync();
        }

        private async Task BootstrapAsync()
        {
            await _engineHost.InitializeAsync();
            var snap = _engineHost.CurrentSnapshotDict;
            var snapJson = _engineHost.CurrentSnapshotJson;
            UpdateTrayIcon(snap);

            var settings = snap["settings"] as JObject;
            bool onboarded = settings?["hasCompletedOnboarding"]?.Value<bool?>() ?? false;
            if (!onboarded)
            {
                ShowWelcomeWindow(snapJson);
            }
            bool autoUpdate = settings?["autoCheckUpdates"]?.Value<bool?>() ?? true;
            _updateManager.StartAutoCheckIfEnabled(autoUpdate);
            _tickTimer.Start();
            Program.AppendLog("Windows host initialized");
        }

        private async Task PerformTickAsync()
        {
            if (_tickBusy) return;
            _tickBusy = true;
            try
            {
                var prevSnap = _engineHost.CurrentSnapshotDict;
                var sensor = _activityMonitor.Sample();
                _lastSensor = sensor;

                var res = await _engineHost.TickAsync(sensor);
                _telemetryRecorder.RecordTick(sensor, prevSnap, res.Snapshot, res.Events);
                ProcessEngineResult(res);

                if (_insightsForm == null || !_insightsForm.Visible)
                {
                    string cardJson = _telemetryRecorder.CheckShouldTriggerWeeklyPostcard(sensor, res.Snapshot);
                    if (!string.IsNullOrEmpty(cardJson))
                    {
                        _overlayController.ShowWeeklyPostcard(res.SnapshotJson, cardJson);
                    }
                }
            }
            catch (Exception ex)
            {
                Program.AppendLog($"PerformTick error: {ex.Message}");
            }
            finally
            {
                _tickBusy = false;
            }
        }

        private void ProcessEngineResult(EngineStepResult res)
        {
            foreach (var ev in res.Events)
            {
                if (ev.Type == "hide_overlay")
                {
                    bool restore = ev.Payload["restoreFocus"]?.Value<bool?>() ?? true;
                    bool fade = ev.Payload["peakEndFade"]?.Value<bool?>() ?? true;
                    bool wakeSeal = (ev.Payload["wakeSeal"]?.Value<bool?>() ?? false) || (ev.Payload["thawFrost"]?.Value<bool?>() ?? false);
                    _overlayController.HideAll(restore, fade, wakeSeal);
                }
                else if (ev.Type == "play_gentle_chime")
                {
                    System.Media.SystemSounds.Asterisk.Play();
                }
            }

            string keepAwakeMode = res.Snapshot["keepAwakeMode"]?.ToString()
                ?? ((res.Snapshot["keepAwakeActive"]?.Value<bool?>() == true) ? "display" : "none");
            SyncSleepAssertion(keepAwakeMode);

            _overlayController.Update(res.Snapshot, res.SnapshotJson);

            if (_popoverForm != null && _popoverForm.Visible) _popoverHost?.PushSnapshotJson(res.SnapshotJson);
            if (_prefsForm != null && _prefsForm.Visible) _prefsHost?.PushSnapshotJson(res.SnapshotJson);
            if (_insightsForm != null && _insightsForm.Visible)
            {
                double now = _clock.Elapsed.TotalSeconds;
                if (now - _lastInsightsPushSec >= 8.0)
                {
                    _lastInsightsPushSec = now;
                    _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(res.Snapshot, _lastSensor));
                }
            }
            UpdateTrayIcon(res.Snapshot);
        }

        private void SyncSleepAssertion(string mode)
        {
            string norm = (mode == "display" || mode == "system") ? mode : "none";
            if (norm == _sleepAssertionMode) return;
            _sleepAssertionMode = norm;
            if (norm == "display")
            {
                NativeMethods.SetThreadExecutionState(
                    NativeMethods.ES_CONTINUOUS | NativeMethods.ES_SYSTEM_REQUIRED | NativeMethods.ES_DISPLAY_REQUIRED
                );
            }
            else if (norm == "system")
            {
                NativeMethods.SetThreadExecutionState(
                    NativeMethods.ES_CONTINUOUS | NativeMethods.ES_SYSTEM_REQUIRED
                );
            }
            else
            {
                NativeMethods.SetThreadExecutionState(NativeMethods.ES_CONTINUOUS);
            }
        }

        // MARK: - Windows (Popover / Welcome / Preferences / Insights)

        private void TogglePopover()
        {
            if (_popoverForm != null && _popoverForm.Visible)
            {
                _popoverForm.Hide();
                return;
            }

            if (_popoverForm == null || _popoverForm.IsDisposed)
            {
                var scr = Screen.FromPoint(Cursor.Position);
                double scale = NativeMethods.GetScreenScaleFactor(scr);
                int w = (int)Math.Round(340 * scale);
                int h = (int)Math.Round(376 * scale);
                var wa = scr.WorkingArea;

                _popoverForm = new UtilityForm
                {
                    FormBorderStyle = FormBorderStyle.None,
                    ShowInTaskbar = false,
                    TopMost = true,
                    StartPosition = FormStartPosition.Manual,
                    Size = new Size(w, h),
                    Location = new Point(wa.Right - w - (int)Math.Round(12 * scale), wa.Bottom - h - (int)Math.Round(12 * scale)),
                    BackColor = IsDarkMode() ? Color.FromArgb(30, 32, 36) : Color.FromArgb(248, 246, 242),
                    OnDeactivateClose = () => _popoverForm?.Hide()
                };
                _popoverHost = new WebViewHost("popover", "", this);
                _popoverForm.Controls.Add(_popoverHost.View);
            }

            PositionPopoverNearWorkArea(_popoverForm);
            _popoverHost.PushSnapshotJson(_engineHost.CurrentSnapshotJson);
            _popoverHost.PushUpdateStateJson(_updateManager.CurrentStateJson());
            _popoverForm.Show();
            NativeMethods.ApplyFramelessFrostedEffect(_popoverForm, IsDarkMode(), true);
            _popoverForm.Activate();
        }

        private static void PositionPopoverNearWorkArea(Form form)
        {
            var scr = Screen.FromPoint(Cursor.Position);
            double scale = NativeMethods.GetScreenScaleFactor(scr);
            var wa = scr.WorkingArea;
            form.Location = new Point(
                wa.Right - form.Width - (int)Math.Round(12 * scale),
                wa.Bottom - form.Height - (int)Math.Round(12 * scale)
            );
        }

        private void ShowWelcomeWindow(string snapshotJson)
        {
            if (_welcomeForm != null && !_welcomeForm.IsDisposed)
            {
                _welcomeHost?.PushSnapshotJson(snapshotJson);
                _welcomeForm.Show();
                _welcomeForm.Activate();
                return;
            }
            var f = CreateUtilityDialog(600, 490, "欢迎使用 MoveNow");
            var host = new WebViewHost("welcome", "", this);
            f.Controls.Add(host.View);
            host.PushSnapshotJson(snapshotJson);
            _welcomeForm = f;
            _welcomeHost = host;
            f.Show();
            NativeMethods.ApplyFramelessFrostedEffect(f, IsDarkMode(), true);
            f.Activate();
        }

        private void ShowPreferencesWindow()
        {
            _popoverForm?.Hide();
            string snapJson = _engineHost.CurrentSnapshotJson;
            if (_prefsForm != null && !_prefsForm.IsDisposed)
            {
                _prefsHost?.PushSnapshotJson(snapJson);
                _prefsHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                _prefsForm.Show();
                _prefsForm.Activate();
                return;
            }
            var f = CreateUtilityDialog(520, 664, "MoveNow 偏好设置");
            f.FormClosing += (_, e) =>
            {
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    f.Hide();
                }
            };
            var host = new WebViewHost("preferences", "", this);
            f.Controls.Add(host.View);
            host.PushSnapshotJson(snapJson);
            host.PushUpdateStateJson(_updateManager.CurrentStateJson());
            _prefsForm = f;
            _prefsHost = host;
            f.Show();
            NativeMethods.ApplyFramelessFrostedEffect(f, IsDarkMode(), true);
            f.Activate();
        }

        private void ShowInsightsWindow()
        {
            _popoverForm?.Hide();
            _overlayController.HideWeeklyPostcard(true);
            var snap = _engineHost.CurrentSnapshotDict;
            string snapJson = _engineHost.CurrentSnapshotJson;
            string insJson = _telemetryRecorder.ExportInsightsJson(snap, _lastSensor);
            _lastInsightsPushSec = _clock.Elapsed.TotalSeconds;

            if (_insightsForm != null && !_insightsForm.IsDisposed)
            {
                _insightsHost?.PushSnapshotJson(snapJson);
                _insightsHost?.PushInsightsJson(insJson);
                _insightsForm.Show();
                _insightsForm.Activate();
                return;
            }
            var f = CreateUtilityDialog(620, 740, "MoveNow 健康节律洞察");
            f.FormClosing += (_, e) =>
            {
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    f.Hide();
                }
            };
            var host = new WebViewHost("insights", "", this);
            f.Controls.Add(host.View);
            host.PushSnapshotJson(snapJson);
            host.PushInsightsJson(insJson);
            _insightsForm = f;
            _insightsHost = host;
            f.Show();
            NativeMethods.ApplyFramelessFrostedEffect(f, IsDarkMode(), true);
            f.Activate();
        }

        private static Form CreateUtilityDialog(int logicalW, int logicalH, string title)
        {
            var scr = Screen.FromPoint(Cursor.Position);
            double scale = NativeMethods.GetScreenScaleFactor(scr);
            int w = (int)Math.Round(logicalW * scale);
            int h = (int)Math.Round(logicalH * scale);
            var wa = scr.WorkingArea;
            return new Form
            {
                Text = title,
                FormBorderStyle = FormBorderStyle.None,
                ShowInTaskbar = true,
                StartPosition = FormStartPosition.Manual,
                Size = new Size(w, h),
                Location = new Point(wa.Left + (wa.Width - w) / 2, wa.Top + (wa.Height - h) / 2),
                BackColor = IsDarkMode() ? Color.FromArgb(30, 32, 36) : Color.FromArgb(248, 246, 242)
            };
        }

        // MARK: - IWebBridgeDelegate

        public void HandleWebMessage(string type, JObject payload, WebViewHost sourceHost)
        {
            _ = HandleWebMessageAsync(type, payload, sourceHost);
        }

        private async Task HandleWebMessageAsync(string type, JObject payload, WebViewHost sourceHost)
        {
            switch (type)
            {
                case "ready":
                    string json = _engineHost.CurrentSnapshotJson;
                    if (sourceHost == _popoverHost)
                    {
                        _popoverHost?.PushSnapshotJson(json);
                        _popoverHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                    }
                    else if (sourceHost == _prefsHost)
                    {
                        _prefsHost?.PushSnapshotJson(json);
                        _prefsHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                    }
                    else if (sourceHost == _insightsHost)
                    {
                        _insightsHost?.PushSnapshotJson(json);
                        _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(_engineHost.CurrentSnapshotDict, _lastSensor));
                    }
                    else if (sourceHost == _welcomeHost)
                    {
                        _welcomeHost?.PushSnapshotJson(json);
                    }
                    else
                    {
                        _overlayController.Update(_engineHost.CurrentSnapshotDict, json);
                    }
                    break;

                case "completeOnboarding":
                    var onbRes = await _engineHost.CompleteOnboardingAsync(payload);
                    _welcomeForm?.Hide();
                    _welcomeForm?.Dispose();
                    _welcomeHost?.Dispose();
                    _welcomeForm = null;
                    _welcomeHost = null;
                    ProcessEngineResult(onbRes);
                    TogglePopover();
                    break;

                case "updateSettings":
                    var updRes = await _engineHost.UpdateSettingsAsync(payload);
                    if (payload["autoCheckUpdates"] != null)
                    {
                        _updateManager.SetAutoCheckEnabled(payload["autoCheckUpdates"].Value<bool>());
                    }
                    ProcessEngineResult(updRes);
                    if (_insightsForm != null && _insightsForm.Visible)
                    {
                        _insightsHost?.PushSnapshotJson(updRes.SnapshotJson);
                        _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(updRes.Snapshot, _lastSensor));
                    }
                    break;

                case "startBreakNow":
                    await StartBreakNowAsync(false);
                    break;

                case "startPreview":
                    _prefsForm?.Hide();
                    await StartBreakNowAsync(true);
                    break;

                case "snooze":
                    ProcessEngineResult(await _engineHost.SnoozeAsync());
                    break;

                case "toggleDnd":
                    await ToggleDndAsync(payload["active"]?.Value<bool?>());
                    break;

                case "setDndDuration":
                    ProcessEngineResult(await _engineHost.SetDndDurationAsync(payload["preset"]?.ToString() ?? "60"));
                    break;

                case "extendCycle":
                    ProcessEngineResult(await _engineHost.ExtendCurrentCycleAsync(payload["minutes"]?.Value<int?>() ?? 15));
                    break;

                case "resetCycle":
                    ProcessEngineResult(await _engineHost.ResetCurrentCycleAsync());
                    break;

                case "resizePopover":
                    if (_popoverForm != null && payload["height"] != null)
                    {
                        double hVal = payload["height"].Value<double>();
                        if (hVal >= 240 && hVal <= 540)
                        {
                            double scale = NativeMethods.GetScreenScaleFactor(Screen.FromControl(_popoverForm));
                            _popoverForm.Size = new Size((int)Math.Round(340 * scale), (int)Math.Round(hVal * scale));
                            PositionPopoverNearWorkArea(_popoverForm);
                        }
                    }
                    break;

                case "escPressed":
                    await HandleEscActionAsync();
                    break;

                case "wakeFromReturn":
                    ProcessEngineResult(await _engineHost.WakeFromReturnAsync());
                    break;

                case "hoverSnooze":
                    await _engineHost.SetHoveringSnoozeAsync(payload["hovering"]?.Value<bool?>() ?? false);
                    break;

                case "openPreferences":
                    ShowPreferencesWindow();
                    break;

                case "openInsights":
                    ShowInsightsWindow();
                    break;

                case "refreshInsights":
                    _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(_engineHost.CurrentSnapshotDict, _lastSensor));
                    break;

                case "previewWeeklyPostcard":
                    _overlayController.ShowWeeklyPostcard(
                        _engineHost.CurrentSnapshotJson,
                        _telemetryRecorder.ExportPostcardPreviewJson(_engineHost.CurrentSnapshotDict)
                    );
                    break;

                case "dismissWeeklyPostcard":
                    _overlayController.HideWeeklyPostcard(true);
                    break;

                case "dragWindow":
                    var form = sourceHost?.View?.FindForm();
                    if (form != null) NativeMethods.DragWindow(form);
                    break;

                case "closeWindow":
                    var targetForm = sourceHost?.View?.FindForm();
                    if (targetForm != null)
                    {
                        if (targetForm == _welcomeForm) targetForm.Close();
                        else targetForm.Hide();
                    }
                    break;

                case "closePopover":
                    _popoverForm?.Hide();
                    break;

                case "checkForUpdates":
                    await _updateManager.CheckForUpdatesAsync(true);
                    break;

                case "installUpdate":
                    await _updateManager.InstallAvailableUpdateAsync();
                    break;

                case "openReleasePage":
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = "https://github.com/xjzc-mt/move-now/releases/latest",
                        UseShellExecute = true
                    });
                    break;

                case "quitApp":
                    ExitApplication();
                    break;
            }
        }

        private async Task StartBreakNowAsync(bool isPreview)
        {
            _popoverForm?.Hide();
            ProcessEngineResult(await _engineHost.StartBreakNowAsync(isPreview));
        }

        private async Task ToggleDndAsync(bool? force = null)
        {
            ProcessEngineResult(await _engineHost.ToggleDndAsync(force));
        }

        private async Task HandleEscActionAsync()
        {
            ProcessEngineResult(await _engineHost.HandleEscKeyAsync());
        }

        // MARK: - Tray Icon Drawing

        private void UpdateTrayIcon(JObject snapshot)
        {
            bool dnd = snapshot?["dndActive"]?.Value<bool?>() ?? false;
            bool avoiding = snapshot?["avoiding"]?.Value<bool?>() ?? false;
            if (dnd == _lastDndState && avoiding == _lastAvoidingState) return;
            _lastDndState = dnd;
            _lastAvoidingState = avoiding;

            var old = _notifyIcon.Icon;
            _notifyIcon.Icon = DrawTrayIcon(dnd, avoiding);
            old?.Dispose();

            _notifyIcon.Text = dnd
                ? "MoveNow · 免打扰中"
                : (avoiding ? "MoveNow · 全屏/会议避让中" : "MoveNow · 动一下");
        }

        private static Icon DrawTrayIcon(bool dnd, bool avoiding)
        {
            using (var bmp = new Bitmap(32, 32))
            using (var g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);

                // Warm oatmeal badge background for crisp visibility across light/dark Windows taskbars
                using (var bgBrush = new SolidBrush(Color.FromArgb(245, 242, 236)))
                using (var bgPath = RoundedRect(new RectangleF(2, 2, 28, 28), 8))
                {
                    g.FillPath(bgBrush, bgPath);
                }

                Color fg = (dnd || avoiding) ? Color.FromArgb(120, 42, 45, 48) : Color.FromArgb(235, 223, 134, 102);
                using (var brush = new SolidBrush(fg))
                using (var pen = new Pen(fg, 2.6f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                {
                    g.FillEllipse(brush, 12.5f, 6.2f, 7.0f, 7.0f);
                    if (dnd || avoiding)
                    {
                        g.DrawLine(pen, 8.5f, 18.5f, 16f, 14.5f);
                        g.DrawLine(pen, 16f, 14.5f, 23.5f, 18.5f);
                    }
                    else
                    {
                        g.DrawLine(pen, 7.5f, 10.5f, 16f, 15.0f);
                        g.DrawLine(pen, 16f, 15.0f, 24.5f, 10.5f);
                    }
                    g.DrawLine(pen, 16f, 14.8f, 16f, 24.8f);
                }

                if (dnd)
                {
                    using (var slashPen = new Pen(Color.FromArgb(210, 60, 64, 70), 2.3f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                    {
                        g.DrawLine(slashPen, 7f, 25f, 25f, 7f);
                    }
                }
                else if (avoiding)
                {
                    using (var dotBrush = new SolidBrush(Color.FromArgb(220, 92, 134, 156)))
                    {
                        g.FillEllipse(dotBrush, 21f, 5.5f, 5.5f, 5.5f);
                    }
                }

                return Icon.FromHandle(bmp.GetHicon());
            }
        }

        private static GraphicsPath RoundedRect(RectangleF rect, float radius)
        {
            var path = new GraphicsPath();
            float d = radius * 2;
            path.AddArc(rect.X, rect.Y, d, d, 180, 90);
            path.AddArc(rect.Right - d, rect.Y, d, d, 270, 90);
            path.AddArc(rect.Right - d, rect.Bottom - d, d, d, 0, 90);
            path.AddArc(rect.X, rect.Bottom - d, d, d, 90, 90);
            path.CloseFigure();
            return path;
        }

        private static bool IsDarkMode()
        {
            try
            {
                using (var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"))
                {
                    object val = key?.GetValue("AppsUseLightTheme");
                    if (val is int i) return i == 0;
                }
            }
            catch
            {
                // Ignore
            }
            return false;
        }

        private void ExitApplication()
        {
            _tickTimer.Stop();
            _telemetryRecorder.FlushNow();
            NativeMethods.SetThreadExecutionState(NativeMethods.ES_CONTINUOUS);
            NativeMethods.UnregisterHotKey(_hotKeyForm.Handle, HotKeyId);
            _wakeWaitHandle?.Unregister(null);
            _notifyIcon.Visible = false;
            _notifyIcon.Dispose();
            _overlayController.Dispose();
            _updateManager.Dispose();
            _activityMonitor.Dispose();
            _engineHost.Dispose();
            _hotKeyForm.Dispose();
            Application.Exit();
        }
    }
}
