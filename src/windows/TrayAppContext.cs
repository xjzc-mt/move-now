using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Threading;
using System.Windows.Forms;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class UtilityForm : Form
    {
        private readonly bool _hideOnDeactivate;

        public UtilityForm(int width, int height, bool hideOnDeactivate)
        {
            _hideOnDeactivate = hideOnDeactivate;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Size = new Size(width, height);
            BackColor = Color.Black;
            TopMost = hideOnDeactivate;

            HandleCreated += (_, __) =>
            {
                DwmHelper.ApplyFrostedBackdrop(Handle, roundedCorners: true);
            };
        }

        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ExStyle |= NativeMethods.WS_EX_TOOLWINDOW;
                return cp;
            }
        }

        protected override void OnDeactivate(EventArgs e)
        {
            base.OnDeactivate(e);
            if (_hideOnDeactivate && Visible)
            {
                Hide();
            }
        }
    }

    internal sealed class HotkeyNativeWindow : NativeWindow, IDisposable
    {
        public event Action HotkeyPressed;
        public event Action EscapePressed;
        private bool _registered;
        private bool _escRegistered;

        public HotkeyNativeWindow()
        {
            CreateHandle(new CreateParams());
            _registered = NativeMethods.RegisterHotKey(
                Handle,
                1,
                NativeMethods.MOD_CONTROL | NativeMethods.MOD_ALT | NativeMethods.MOD_NOREPEAT,
                NativeMethods.VK_R
            );
        }

        public void SetEscapeCapture(bool enabled)
        {
            if (Handle == IntPtr.Zero) return;
            if (enabled && !_escRegistered)
            {
                _escRegistered = NativeMethods.RegisterHotKey(
                    Handle,
                    2,
                    NativeMethods.MOD_NOREPEAT,
                    NativeMethods.VK_ESCAPE
                );
            }
            else if (!enabled && _escRegistered)
            {
                NativeMethods.UnregisterHotKey(Handle, 2);
                _escRegistered = false;
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == NativeMethods.WM_HOTKEY)
            {
                int id = m.WParam.ToInt32();
                if (id == 1) HotkeyPressed?.Invoke();
                else if (id == 2) EscapePressed?.Invoke();
            }
            base.WndProc(ref m);
        }

        public void Dispose()
        {
            SetEscapeCapture(false);
            if (_registered && Handle != IntPtr.Zero)
            {
                NativeMethods.UnregisterHotKey(Handle, 1);
                _registered = false;
            }
            DestroyHandle();
        }
    }

    internal sealed class TrayAppContext : ApplicationContext, IWebBridgeDelegate
    {
        private readonly NotifyIcon _trayIcon;
        private readonly ContextMenuStrip _trayMenu;
        private readonly HotkeyNativeWindow _hotkeyWindow;
        private readonly EventWaitHandle _wakeSignal;
        private readonly RegisteredWaitHandle _wakeReg;

        private readonly ActivityMonitor _activityMonitor;
        private readonly EngineHost _engineHost;
        private readonly TelemetryRecorder _telemetryRecorder;
        private readonly UpdateManager _updateManager;
        private readonly OverlayController _overlayController;
        private readonly System.Windows.Forms.Timer _tickTimer;

        private UtilityForm _popoverForm;
        private WebViewHost _popoverHost;
        private UtilityForm _welcomeForm;
        private WebViewHost _welcomeHost;
        private UtilityForm _prefsForm;
        private WebViewHost _prefsHost;
        private bool _restorePrefsAfterPreview;
        private UtilityForm _insightsForm;
        private WebViewHost _insightsHost;

        private SensorReading _lastSensor;
        private DateTime _lastInsightsPush = DateTime.MinValue;
        private bool _lastDndState;
        private bool _lastAvoidingState;
        private string _lastAvoidingReason = "";
        private bool _lastHasUpdateBadge;
        private string _lastUpdateBadgeVer = "";
        private string _sleepAssertionMode = "none";
        private readonly Stopwatch _escDebounceClock = Stopwatch.StartNew();
        private double _lastEscActionSec = -999;
        private Icon _currentIcon;

        public TrayAppContext(EventWaitHandle wakeSignal)
        {
            _wakeSignal = wakeSignal;
            _activityMonitor = new ActivityMonitor();
            _telemetryRecorder = new TelemetryRecorder();
            _engineHost = new EngineHost(fallbackWorkElapsedSec: _telemetryRecorder.ActiveOngoingWorkSeedSec());
            _updateManager = new UpdateManager();
            _overlayController = new OverlayController(this)
            {
                OnEscKey = HandleEscAction
            };

            _updateManager.StateChanged += json =>
            {
                _popoverHost?.PushUpdateStateJson(json);
                _prefsHost?.PushUpdateStateJson(json);
                if (_trayIcon != null)
                {
                    UpdateTrayIcon(_engineHost.CurrentSnapshot().Dict);
                }
            };
            _updateManager.OnPrepareForRestart = () =>
            {
                Program.AppendLog("update=prepareForRestart v" + _updateManager.LatestVersion);
                ExitApplication();
            };

            _trayMenu = BuildTrayMenu();
            _currentIcon = DrawTrayIcon(false, false, false);
            _trayIcon = new NotifyIcon
            {
                Icon = _currentIcon,
                Text = "MoveNow · 双击立即放松",
                Visible = true,
                ContextMenuStrip = _trayMenu
            };
            _trayIcon.MouseClick += (_, e) =>
            {
                if (e.Button == MouseButtons.Middle ||
                    (e.Button == MouseButtons.Left && (Control.ModifierKeys & Keys.Alt) == Keys.Alt))
                {
                    TriggerRestShortcut();
                }
                else if (e.Button == MouseButtons.Left)
                {
                    TogglePopover();
                }
            };
            _trayIcon.MouseDoubleClick += (_, e) =>
            {
                if (e.Button == MouseButtons.Left)
                {
                    TriggerRestShortcut();
                }
            };

            _hotkeyWindow = new HotkeyNativeWindow();
            _hotkeyWindow.HotkeyPressed += TriggerRestShortcut;
            _hotkeyWindow.EscapePressed += HandleEscAction;

            var syncCtx = SynchronizationContext.Current;
            _wakeReg = ThreadPool.RegisterWaitForSingleObject(_wakeSignal, (_, __) =>
            {
                syncCtx?.Post(___ => TogglePopover(), null);
            }, null, -1, false);

            EnsurePopoverInitialized();

            var initial = _engineHost.CurrentSnapshot();
            UpdateTrayIcon(initial.Dict);

            var settings = initial.Dict["settings"] as JObject;
            bool onboarded = settings?.Value<bool?>("hasCompletedOnboarding") ?? false;
            if (!onboarded)
            {
                ShowWelcomeWindow(initial.Json);
            }

            bool autoUpdateOn = settings?.Value<bool?>("autoCheckUpdates") ?? true;
            bool autoInstallOn = settings?.Value<bool?>("autoInstallUpdates") ?? true;
            _updateManager.StartAutoCheckIfEnabled(autoUpdateOn, autoInstallOn);

            _tickTimer = new System.Windows.Forms.Timer { Interval = 500 };
            _tickTimer.Tick += (_, __) => PerformTick();
            _tickTimer.Start();
        }

        private ContextMenuStrip BuildTrayMenu()
        {
            var menu = new ContextMenuStrip();
            menu.Items.Add("立即放松一下 (Ctrl+Alt+R)", null, (_, __) => TriggerRestShortcut());
            menu.Items.Add("健康节律洞察", null, (_, __) => ShowInsightsWindow());
            menu.Items.Add("免打扰 1 小时", null, (_, __) =>
            {
                RunEngineAction(() => _engineHost.SetDndDuration("60"));
            });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("偏好设置", null, (_, __) => ShowPreferencesWindow());
            menu.Items.Add("检查更新", null, (_, __) =>
            {
                ShowPreferencesWindow();
                _ = _updateManager.CheckForUpdatesAsync(true);
            });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("退出 MoveNow", null, (_, __) => ExitApplication());
            return menu;
        }

        private void EnsurePopoverInitialized()
        {
            if (_popoverForm != null && !_popoverForm.IsDisposed) return;
            _popoverForm = new UtilityForm(340, 386, hideOnDeactivate: true);
            _popoverHost = new WebViewHost("popover", "", this);
            _popoverForm.Controls.Add(_popoverHost.Control);
        }

        private bool IsFullscreenOverlayProtected()
        {
            var snap = _engineHost.CurrentSnapshot().Dict;
            string phase = snap.Value<string>("phase") ?? "working";
            string mode = snap.Value<string>("presentationMode") ?? "fullscreen";
            return phase == "sealed" || (phase == "resting" && mode == "fullscreen");
        }

        private void TogglePopover()
        {
            EnsurePopoverInitialized();
            if (_popoverForm.Visible)
            {
                _popoverForm.Hide();
                return;
            }
            if (IsFullscreenOverlayProtected())
            {
                _overlayController.EnsureProtectedOverlayVisible();
                return;
            }
            var snap = _engineHost.CurrentSnapshot();
            string updateJson = _updateManager.CurrentStateJson();
            var cursor = Cursor.Position;
            _popoverHost.SyncPopoverBeforeShow(snap.Json, updateJson, syncedHeight =>
            {
                if (_popoverForm == null || _popoverForm.IsDisposed || _popoverForm.Visible) return;
                if (syncedHeight.HasValue && syncedHeight.Value >= 240 && syncedHeight.Value <= 540)
                {
                    _popoverForm.Height = syncedHeight.Value;
                }
                var screen = Screen.FromPoint(cursor);
                var wa = screen.WorkingArea;
                int x = Math.Max(wa.Left + 8, Math.Min(wa.Right - _popoverForm.Width - 8, cursor.X - _popoverForm.Width / 2));
                int y = wa.Bottom - _popoverForm.Height - 10;
                if (cursor.Y < wa.Top + wa.Height / 2)
                {
                    y = wa.Top + 10;
                }
                _popoverForm.Location = new Point(x, y);
                _popoverForm.Show();
                _popoverForm.Activate();
            });
        }

        private void HidePopover()
        {
            if (_popoverForm != null && !_popoverForm.IsDisposed && _popoverForm.Visible)
            {
                _popoverForm.Hide();
            }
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
            _welcomeForm = new UtilityForm(600, 490, hideOnDeactivate: false);
            CenterOnPrimary(_welcomeForm);
            _welcomeHost = new WebViewHost("welcome", "", this);
            _welcomeForm.Controls.Add(_welcomeHost.Control);
            _welcomeHost.PushSnapshotJson(snapshotJson);
            _welcomeForm.Show();
            _welcomeForm.Activate();
        }

        private void ShowPreferencesWindow()
        {
            HidePopover();
            var snap = _engineHost.CurrentSnapshot();
            string updateJson = _updateManager.CurrentStateJson();
            if (_prefsForm != null && !_prefsForm.IsDisposed)
            {
                if (!_prefsForm.Visible)
                {
                    _prefsForm.Opacity = 0.01;
                    _prefsForm.Show();
                    _prefsForm.Activate();
                    _prefsHost?.ResetAndPushPreferencesJson(snap.Json, updateJson, () =>
                    {
                        if (_prefsForm != null && !_prefsForm.IsDisposed)
                        {
                            _prefsForm.Opacity = 1.0;
                        }
                    });
                }
                else
                {
                    _prefsHost?.ResetAndPushPreferencesJson(snap.Json, updateJson, () =>
                    {
                        if (_prefsForm != null && !_prefsForm.IsDisposed)
                        {
                            _prefsForm.Show();
                            _prefsForm.Activate();
                        }
                    });
                }
                return;
            }
            _prefsForm = new UtilityForm(520, 664, hideOnDeactivate: false);
            _prefsForm.VisibleChanged += (_, __) =>
            {
                if (_prefsForm != null && !_prefsForm.IsDisposed && !_prefsForm.Visible && !_restorePrefsAfterPreview)
                {
                    _prefsHost?.ResetPreferencesView();
                }
            };
            CenterOnPrimary(_prefsForm);
            _prefsHost = new WebViewHost("preferences", "", this);
            _prefsForm.Controls.Add(_prefsHost.Control);
            _prefsHost.PushSnapshotJson(snap.Json);
            _prefsHost.PushUpdateStateJson(updateJson);
            _prefsForm.Show();
            _prefsForm.Activate();
        }

        private void ShowInsightsWindow()
        {
            _restorePrefsAfterPreview = false;
            HidePopover();
            _overlayController.HideWeeklyPostcard(immediate: true);
            var snap = _engineHost.CurrentSnapshot();
            string insJson = _telemetryRecorder.ExportInsightsJson(snap.Dict, _lastSensor);
            _lastInsightsPush = DateTime.UtcNow;

            if (_insightsForm != null && !_insightsForm.IsDisposed)
            {
                _insightsHost?.PushSnapshotJson(snap.Json);
                if (!_insightsForm.Visible)
                {
                    _insightsForm.Opacity = 0.01;
                    _insightsForm.Show();
                    _insightsForm.Activate();
                    _insightsHost?.ResetAndPushInsightsJson(insJson, () =>
                    {
                        if (_insightsForm != null && !_insightsForm.IsDisposed)
                        {
                            _insightsForm.Opacity = 1.0;
                        }
                    });
                }
                else
                {
                    _insightsHost?.ResetAndPushInsightsJson(insJson, () =>
                    {
                        if (_insightsForm != null && !_insightsForm.IsDisposed)
                        {
                            _insightsForm.Show();
                            _insightsForm.Activate();
                        }
                    });
                }
                return;
            }
            _insightsForm = new UtilityForm(620, 740, hideOnDeactivate: false);
            _insightsForm.VisibleChanged += (_, __) =>
            {
                if (_insightsForm != null && !_insightsForm.IsDisposed && !_insightsForm.Visible)
                {
                    _insightsHost?.ResetInsightsView();
                }
            };
            CenterOnPrimary(_insightsForm);
            _insightsHost = new WebViewHost("insights", "", this);
            _insightsForm.Controls.Add(_insightsHost.Control);
            _insightsHost.PushSnapshotJson(snap.Json);
            _insightsHost.PushInsightsJson(insJson);
            _insightsForm.Show();
            _insightsForm.Activate();
        }

        private static void CenterOnPrimary(Form form)
        {
            var wa = (Screen.PrimaryScreen ?? Screen.AllScreens[0]).WorkingArea;
            form.Location = new Point(
                wa.Left + Math.Max(0, (wa.Width - form.Width) / 2),
                wa.Top + Math.Max(0, (wa.Height - form.Height) / 2)
            );
        }

        private void PerformTick()
        {
            var prevSnap = _engineHost.CurrentSnapshot().Dict;
            var sensor = _activityMonitor.Sample();
            _lastSensor = sensor;
            var res = _engineHost.Tick(sensor);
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

            MaybeAutoInstallStagedUpdate(sensor, res.Snapshot);
        }

        private void MaybeAutoInstallStagedUpdate(SensorReading sensor, JObject snapshot)
        {
            if (!_updateManager.IsReadyForIdleAutoInstall) return;
            string phase = snapshot.Value<string>("phase") ?? "working";
            if (phase != "working" && phase != "waiting_activity") return;
            if ((snapshot.Value<bool?>("isPreview") ?? false) || (snapshot.Value<bool?>("quietSealPending") ?? false))
            {
                return;
            }
            if ((_popoverForm != null && _popoverForm.Visible) ||
                (_prefsForm != null && _prefsForm.Visible) ||
                (_insightsForm != null && _insightsForm.Visible) ||
                (_welcomeForm != null && _welcomeForm.Visible) ||
                _overlayController.HasAnyVisibleWindow)
            {
                return;
            }
            double idleSec = Math.Min(sensor.SecondsSinceLastKey, sensor.SecondsSinceLastMouse);
            if (idleSec < 45.0) return;
            Program.AppendLog($"autoUpdate=idleApply v{_updateManager.LatestVersion} idle={(int)idleSec}s");
            _updateManager.ApplyStagedUpdateNow();
        }

        private void ProcessEngineResult(EngineStepResult res)
        {
            foreach (var ev in res.Events)
            {
                if (ev.Type == "hide_overlay")
                {
                    bool restore = ev.Payload.Value<bool?>("restoreFocus") ?? true;
                    bool fade = ev.Payload.Value<bool?>("peakEndFade") ?? true;
                    bool wakeSeal = (ev.Payload.Value<bool?>("wakeSeal") ?? ev.Payload.Value<bool?>("thawFrost")) ?? false;
                    bool cancelGentle = ev.Payload.Value<bool?>("cancelGentleSeal") ?? false;
                    bool fastDismiss = ev.Payload.Value<bool?>("fastDismiss") ?? false;
                    _overlayController.HideAll(restore, fade, wakeSeal, cancelGentle, fastDismiss);
                }
                else if (ev.Type == "play_gentle_chime")
                {
                    try { System.Media.SystemSounds.Asterisk.Play(); } catch { }
                }
            }

            string mode = res.Snapshot.Value<string>("keepAwakeMode")
                ?? ((res.Snapshot.Value<bool?>("keepAwakeActive") ?? false) ? "display" : "none");
            SyncSleepAssertion(mode);

            string curPhase = res.Snapshot.Value<string>("phase") ?? "working";
            string curMode = res.Snapshot.Value<string>("presentationMode") ?? "fullscreen";
            _hotkeyWindow?.SetEscapeCapture(curPhase == "resting" && curMode == "fullscreen");

            _overlayController.Update(res.Snapshot, res.SnapshotJson);

            if (_restorePrefsAfterPreview)
            {
                string phase = res.Snapshot.Value<string>("phase") ?? "working";
                bool isPrev = res.Snapshot.Value<bool?>("isPreview") ?? false;
                if (phase != "resting" || !isPrev)
                {
                    _restorePrefsAfterPreview = false;
                    if (_prefsForm != null && !_prefsForm.IsDisposed && !IsFullscreenOverlayProtected())
                    {
                        _prefsHost?.PushSnapshotJson(res.SnapshotJson);
                        _prefsHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                        _prefsForm.Opacity = 1.0;
                        _prefsForm.Show();
                        _prefsForm.Activate();
                    }
                }
            }

            if (_popoverForm != null && _popoverForm.Visible)
            {
                _popoverHost?.PushSnapshotJson(res.SnapshotJson);
            }
            if (_prefsForm != null && _prefsForm.Visible)
            {
                _prefsHost?.PushSnapshotJson(res.SnapshotJson);
            }
            if (_insightsForm != null && _insightsForm.Visible && (DateTime.UtcNow - _lastInsightsPush).TotalSeconds >= 8.0)
            {
                _lastInsightsPush = DateTime.UtcNow;
                _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(res.Snapshot, _lastSensor));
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
                NativeMethods.SetThreadExecutionState(NativeMethods.ES_CONTINUOUS | NativeMethods.ES_SYSTEM_REQUIRED | NativeMethods.ES_DISPLAY_REQUIRED);
            }
            else if (norm == "system")
            {
                NativeMethods.SetThreadExecutionState(NativeMethods.ES_CONTINUOUS | NativeMethods.ES_SYSTEM_REQUIRED);
            }
            else
            {
                NativeMethods.SetThreadExecutionState(NativeMethods.ES_CONTINUOUS);
            }
        }

        public void HandleWebMessage(string type, JObject payload, WebViewHost sourceHost)
        {
            switch (type)
            {
                case "ready":
                {
                    var snap = _engineHost.CurrentSnapshot();
                    if (sourceHost == _popoverHost)
                    {
                        _popoverHost?.PushSnapshotJson(snap.Json);
                        _popoverHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                    }
                    else if (sourceHost == _prefsHost)
                    {
                        _prefsHost?.PushSnapshotJson(snap.Json);
                        _prefsHost?.PushUpdateStateJson(_updateManager.CurrentStateJson());
                    }
                    else if (sourceHost == _insightsHost)
                    {
                        _insightsHost?.PushSnapshotJson(snap.Json);
                        _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(snap.Dict, _lastSensor));
                    }
                    else if (sourceHost == _welcomeHost)
                    {
                        _welcomeHost?.PushSnapshotJson(snap.Json);
                    }
                    else
                    {
                        _overlayController.Update(snap.Dict, snap.Json);
                    }
                    break;
                }
                case "completeOnboarding":
                {
                    var prevSnap = _engineHost.CurrentSnapshot().Dict;
                    var res = _engineHost.CompleteOnboarding(payload);
                    _telemetryRecorder.RecordActionTransition(_lastSensor, prevSnap, res.Snapshot, res.Events);
                    if (_welcomeForm != null && !_welcomeForm.IsDisposed)
                    {
                        _welcomeForm.Hide();
                        _welcomeForm.Dispose();
                        _welcomeForm = null;
                        _welcomeHost?.Dispose();
                        _welcomeHost = null;
                    }
                    ProcessEngineResult(res);
                    TogglePopover();
                    break;
                }
                case "updateSettings":
                {
                    var res = RunEngineAction(() => _engineHost.UpdateSettings(payload));
                    if (payload.TryGetValue("autoCheckUpdates", out var autoTok))
                    {
                        _updateManager.SetAutoCheckEnabled(autoTok.Value<bool>());
                    }
                    if (payload.TryGetValue("autoInstallUpdates", out var autoInstTok))
                    {
                        _updateManager.SetAutoInstallEnabled(autoInstTok.Value<bool>());
                    }
                    if (_insightsForm != null && _insightsForm.Visible)
                    {
                        _insightsHost?.PushSnapshotJson(res.SnapshotJson);
                        _insightsHost?.PushInsightsJson(_telemetryRecorder.ExportInsightsJson(res.Snapshot, _lastSensor));
                    }
                    break;
                }
                case "startBreakNow":
                    _restorePrefsAfterPreview = false;
                    HidePopover();
                    RunEngineAction(() => _engineHost.StartBreakNow(false));
                    break;
                case "startPreview":
                {
                    bool wasPrefsVisible = _prefsForm != null && !_prefsForm.IsDisposed && _prefsForm.Visible;
                    _restorePrefsAfterPreview = wasPrefsVisible;
                    _prefsForm?.Hide();
                    HidePopover();
                    var prevSnap = _engineHost.CurrentSnapshot().Dict;
                    var res = _engineHost.StartBreakNow(true);
                    _telemetryRecorder.RecordActionTransition(_lastSensor, prevSnap, res.Snapshot, res.Events);
                    _restorePrefsAfterPreview = wasPrefsVisible && (res.Snapshot.Value<bool?>("isPreview") ?? false);
                    ProcessEngineResult(res);
                    break;
                }
                case "snooze":
                    RunEngineAction(() => _engineHost.Snooze());
                    break;
                case "toggleDnd":
                {
                    bool? force = payload.TryGetValue("active", out var tok) ? tok.Value<bool>() : (bool?)null;
                    RunEngineAction(() => _engineHost.ToggleDnd(force));
                    break;
                }
                case "setDndDuration":
                    RunEngineAction(() => _engineHost.SetDndDuration(payload.Value<string>("preset") ?? "60"));
                    break;
                case "extendCycle":
                    RunEngineAction(() => _engineHost.ExtendCurrentCycle(payload.Value<int?>("minutes") ?? 15));
                    break;
                case "resetCycle":
                    RunEngineAction(() => _engineHost.ResetCurrentCycle());
                    break;
                case "resizePopover":
                {
                    int h = payload.Value<int?>("height") ?? 0;
                    if (_popoverForm != null && !_popoverForm.IsDisposed && h >= 240 && h <= 540 && _popoverForm.Height != h)
                    {
                        int dy = h - _popoverForm.Height;
                        _popoverForm.Height = h;
                        _popoverForm.Top = Math.Max(8, _popoverForm.Top - dy);
                    }
                    break;
                }
                case "escPressed":
                    HandleEscAction();
                    break;
                case "wakeFromReturn":
                    if (!_activityMonitor.HasGenuineSealedWakeInput()) break;
                    RunEngineAction(() => _engineHost.WakeFromReturn());
                    break;
                case "hoverSnooze":
                    _engineHost.SetHoveringSnooze(payload.Value<bool?>("hovering") ?? false);
                    break;
                case "openPreferences":
                    ShowPreferencesWindow();
                    break;
                case "openInsights":
                    ShowInsightsWindow();
                    break;
                case "previewWeeklyPostcard":
                {
                    var snap = _engineHost.CurrentSnapshot();
                    _overlayController.ShowWeeklyPostcard(snap.Json, _telemetryRecorder.ExportPostcardPreviewJson(snap.Dict));
                    break;
                }
                case "dismissWeeklyPostcard":
                    _overlayController.HideWeeklyPostcard(immediate: true);
                    break;
                case "checkForUpdates":
                    _ = _updateManager.CheckForUpdatesAsync(true);
                    break;
                case "installUpdate":
                    _ = _updateManager.InstallAvailableUpdateAsync();
                    break;
                case "openReleasePage":
                    try
                    {
                        Process.Start(new ProcessStartInfo("https://github.com/xjzc-mt/move-now/releases/latest") { UseShellExecute = true });
                    }
                    catch { }
                    break;
                case "dragWindow":
                {
                    Form hostForm = FindFormForHost(sourceHost);
                    if (hostForm != null && !hostForm.IsDisposed)
                    {
                        NativeMethods.ReleaseCapture();
                        NativeMethods.SendMessage(hostForm.Handle, NativeMethods.WM_NCLBUTTONDOWN, NativeMethods.HT_CAPTION, 0);
                    }
                    break;
                }
                case "closeWindow":
                {
                    Form hostForm = FindFormForHost(sourceHost);
                    hostForm?.Hide();
                    break;
                }
                case "closePopover":
                    HidePopover();
                    break;
                case "quitApp":
                    ExitApplication();
                    break;
            }
        }

        private Form FindFormForHost(WebViewHost host)
        {
            if (host == _prefsHost) return _prefsForm;
            if (host == _insightsHost) return _insightsForm;
            if (host == _welcomeHost) return _welcomeForm;
            return null;
        }

        private EngineStepResult RunEngineAction(Func<EngineStepResult> action)
        {
            var prevSnap = _engineHost.CurrentSnapshot().Dict;
            var res = action();
            _telemetryRecorder.RecordActionTransition(_lastSensor, prevSnap, res.Snapshot, res.Events);
            ProcessEngineResult(res);
            return res;
        }

        private void HandleEscAction()
        {
            double nowSec = _escDebounceClock.Elapsed.TotalSeconds;
            if ((nowSec - _lastEscActionSec) < 0.055) return;
            _lastEscActionSec = nowSec;
            RunEngineAction(() => _engineHost.HandleEscKey());
        }

        private void TriggerRestShortcut()
        {
            _restorePrefsAfterPreview = false;
            HidePopover();
            RunEngineAction(() => _engineHost.StartBreakNow(false, fromShortcut: true));
        }

        private void UpdateTrayIcon(JObject snapshot)
        {
            bool dnd = snapshot.Value<bool?>("dndActive") ?? false;
            bool avoiding = snapshot.Value<bool?>("avoiding") ?? false;
            string reason = snapshot.Value<string>("avoidingReason") ?? "";
            bool hasUpdate = _updateManager?.HasUpdateAvailable ?? false;
            string updateVer = hasUpdate ? (_updateManager?.LatestVersion ?? "") : "";
            if (dnd == _lastDndState &&
                avoiding == _lastAvoidingState &&
                reason == _lastAvoidingReason &&
                hasUpdate == _lastHasUpdateBadge &&
                updateVer == _lastUpdateBadgeVer) return;
            _lastDndState = dnd;
            _lastAvoidingState = avoiding;
            _lastAvoidingReason = reason;
            _lastHasUpdateBadge = hasUpdate;
            _lastUpdateBadgeVer = updateVer;

            var old = _currentIcon;
            _currentIcon = DrawTrayIcon(dnd, avoiding, hasUpdate);
            _trayIcon.Icon = _currentIcon;
            old?.Dispose();

            string baseTip;
            if (dnd)
            {
                baseTip = "MoveNow · 免打扰中";
            }
            else if (avoiding)
            {
                baseTip = reason == "meeting"
                    ? "MoveNow · 通话/会议避让中"
                    : (reason == "mirroring" ? "MoveNow · 镜像投屏避让中" : "MoveNow · 全屏演示避让中");
            }
            else
            {
                baseTip = "MoveNow · 双击立即放松";
            }

            string fullTip = (hasUpdate && !string.IsNullOrEmpty(updateVer))
                ? (baseTip + " · 新版本 v" + updateVer + " 可更新")
                : baseTip;
            _trayIcon.Text = fullTip.Length > 60 ? fullTip.Substring(0, 60) : fullTip;
        }

        private static Icon DrawTrayIcon(bool dnd, bool avoiding, bool hasUpdate = false)
        {
            using (var bmp = new Bitmap(32, 32))
            using (var g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);

                int alpha = (dnd || avoiding) ? 140 : 245;
                var fg = Color.FromArgb(alpha, 245, 243, 238);
                using (var bgBrush = new SolidBrush(Color.FromArgb(220, 44, 48, 52)))
                using (var fgBrush = new SolidBrush(fg))
                using (var pen = new Pen(fg, 2.8f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                {
                    g.FillEllipse(bgBrush, 1, 1, 30, 30);
                    g.FillEllipse(fgBrush, 12.6f, 6.2f, 6.8f, 6.8f);
                    if (dnd || avoiding)
                    {
                        g.DrawLine(pen, 8.5f, 19.5f, 16f, 14.5f);
                        g.DrawLine(pen, 16f, 14.5f, 23.5f, 19.5f);
                    }
                    else
                    {
                        g.DrawLine(pen, 7.5f, 10.5f, 16f, 15.2f);
                        g.DrawLine(pen, 16f, 15.2f, 24.5f, 10.5f);
                    }
                    g.DrawLine(pen, 16f, 14.8f, 16f, 25.5f);

                    if (dnd)
                    {
                        using (var slashPen = new Pen(Color.FromArgb(240, 223, 134, 102), 2.4f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                        {
                            g.DrawLine(slashPen, 7f, 25f, 25f, 7f);
                        }
                    }
                    else if (avoiding && !hasUpdate)
                    {
                        using (var dotBrush = new SolidBrush(Color.FromArgb(240, 223, 134, 102)))
                        {
                            g.FillEllipse(dotBrush, 22.5f, 6.5f, 5.5f, 5.5f);
                        }
                    }

                    if (hasUpdate)
                    {
                        using (var haloBrush = new SolidBrush(Color.FromArgb(235, 36, 40, 44)))
                        using (var badgeBrush = new SolidBrush(Color.FromArgb(255, 242, 120, 82)))
                        {
                            g.FillEllipse(haloBrush, 20.2f, 2.8f, 9.0f, 9.0f);
                            g.FillEllipse(badgeBrush, 21.5f, 4.1f, 6.4f, 6.4f);
                        }
                    }
                }
                IntPtr hIcon = bmp.GetHicon();
                return (Icon)Icon.FromHandle(hIcon).Clone();
            }
        }

        private void ExitApplication()
        {
            _tickTimer.Stop();
            _engineHost.FlushPersistence();
            _telemetryRecorder.FlushNow();
            SyncSleepAssertion("none");
            _overlayController.Dispose();
            _hotkeyWindow.Dispose();
            _wakeReg?.Unregister(null);
            _trayIcon.Visible = false;
            _trayIcon.Dispose();
            _currentIcon?.Dispose();
            _trayMenu.Dispose();
            _activityMonitor.Dispose();
            Application.ExitThread();
        }
    }
}
