using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal interface IWebBridgeDelegate
    {
        void HandleWebMessage(string type, JObject payload, WebViewHost sourceHost);
    }

    internal sealed class WebViewHost : IDisposable
    {
        private static Task<CoreWebView2Environment> _sharedEnvTask;

        public WebView2 Control { get; }
        private readonly IWebBridgeDelegate _delegate;
        private readonly string _pageName;
        private readonly string _queryString;
        private bool _isReady;
        private bool _disposed;

        private string _pendingViewportJson;
        private string _pendingSnapshotJson;
        private string _pendingInsightsJson;
        private string _pendingPostcardJson;
        private string _pendingUpdateJson;

        public WebViewHost(string pageName, string queryString, IWebBridgeDelegate bridgeDelegate)
        {
            _pageName = pageName;
            _queryString = queryString ?? "";
            _delegate = bridgeDelegate;

            Control = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.Transparent
            };

            InitializeAsync();
        }

        private static Task<CoreWebView2Environment> GetEnvironmentAsync()
        {
            if (_sharedEnvTask == null)
            {
                string userData = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "MoveNow",
                    "WebView2"
                );
                Directory.CreateDirectory(userData);
                _sharedEnvTask = CoreWebView2Environment.CreateAsync(null, userData);
            }
            return _sharedEnvTask;
        }

        private async void InitializeAsync()
        {
            try
            {
                var env = await GetEnvironmentAsync();
                if (_disposed || Control.IsDisposed) return;

                await Control.EnsureCoreWebView2Async(env);
                if (_disposed || Control.IsDisposed || Control.CoreWebView2 == null) return;

                var core = Control.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;

                string uiRoot = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "ui");
                core.SetVirtualHostNameToFolderMapping(
                    "movenow.local",
                    uiRoot,
                    CoreWebView2HostResourceAccessKind.Allow
                );

                core.WebMessageReceived += OnWebMessageReceived;
                core.NavigationCompleted += OnNavigationCompleted;
                core.ProcessFailed += OnProcessFailed;

                string url = "https://movenow.local/views/" + _pageName + ".html" + _queryString;
                core.Navigate(url);
            }
            catch (Exception ex)
            {
                Program.AppendLog("WebView2 init error (" + _pageName + "): " + ex.Message);
            }
        }

        private void OnProcessFailed(object sender, CoreWebView2ProcessFailedEventArgs e)
        {
            if (_disposed || Control.IsDisposed) return;
            _isReady = false;
            try
            {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
                {
                    _sharedEnvTask = null;
                    InitializeAsync();
                }
                else if (Control.CoreWebView2 != null)
                {
                    string url = "https://movenow.local/views/" + _pageName + ".html" + _queryString;
                    Control.CoreWebView2.Navigate(url);
                }
            }
            catch (Exception ex)
            {
                Program.AppendLog("WebView2 recovery error (" + _pageName + "): " + ex.Message);
            }
        }

        private void OnNavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            _isReady = true;
            FlushPending();
        }

        private void OnWebMessageReceived(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                string raw = e.TryGetWebMessageAsString();
                if (string.IsNullOrEmpty(raw)) return;
                var obj = JObject.Parse(raw);
                string type = obj.Value<string>("type") ?? "";
                var payload = obj["payload"] as JObject ?? new JObject();

                if (type == "ready")
                {
                    _isReady = true;
                    FlushPending();
                }
                _delegate?.HandleWebMessage(type, payload, this);
            }
            catch
            {
                // Ignore malformed messages
            }
        }

        private void FlushPending()
        {
            if (_pendingViewportJson != null) Eval("window.__moveNowConfigureViewport && window.__moveNowConfigureViewport(" + _pendingViewportJson + ");");
            if (_pendingSnapshotJson != null) Eval("window.__moveNowReceiveState && window.__moveNowReceiveState(" + _pendingSnapshotJson + ");");
            if (_pendingInsightsJson != null) Eval("window.__moveNowReceiveInsights && window.__moveNowReceiveInsights(" + _pendingInsightsJson + ");");
            if (_pendingPostcardJson != null) Eval("window.__moveNowReceivePostcard && window.__moveNowReceivePostcard(" + _pendingPostcardJson + ");");
            if (_pendingUpdateJson != null) Eval("window.__moveNowReceiveUpdateState && window.__moveNowReceiveUpdateState(" + _pendingUpdateJson + ");");
        }

        public void PushViewportConfigJson(string json)
        {
            _pendingViewportJson = json;
            if (_isReady) Eval("window.__moveNowConfigureViewport && window.__moveNowConfigureViewport(" + json + ");");
        }

        public void PushSnapshotJson(string json)
        {
            _pendingSnapshotJson = json;
            if (_isReady) Eval("window.__moveNowReceiveState && window.__moveNowReceiveState(" + json + ");");
        }

        public void PushInsightsJson(string json)
        {
            _pendingInsightsJson = json;
            if (_isReady) Eval("window.__moveNowReceiveInsights && window.__moveNowReceiveInsights(" + json + ");");
        }

        public void ResetInsightsView()
        {
            if (_isReady) Eval("window.__moveNowResetInsightsView && window.__moveNowResetInsightsView();");
        }

        public void ResetPreferencesView()
        {
            if (_isReady) Eval("window.__moveNowResetPreferencesView && window.__moveNowResetPreferencesView();");
        }

        public void SyncPopoverBeforeShow(string snapshotJson, string updateJson, Action<int?> onReady)
        {
            _pendingSnapshotJson = snapshotJson;
            _pendingUpdateJson = updateJson;
            if (!_isReady || _disposed || Control.IsDisposed || Control.CoreWebView2 == null)
            {
                onReady?.Invoke(null);
                return;
            }
            bool fired = false;
            Action<int?> fireOnce = h =>
            {
                if (fired) return;
                fired = true;
                onReady?.Invoke(h);
            };
            var fallback = new System.Windows.Forms.Timer { Interval = 140 };
            fallback.Tick += (_, __) =>
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce(null);
            };
            fallback.Start();
            string script = "(function(){ if (window.__moveNowSyncPopover) { return window.__moveNowSyncPopover(" + snapshotJson + ", " + updateJson + "); } if (window.__moveNowReceiveState) window.__moveNowReceiveState(" + snapshotJson + "); if (window.__moveNowReceiveUpdateState) window.__moveNowReceiveUpdateState(" + updateJson + "); return null; })();";
            try
            {
                var task = Control.CoreWebView2.ExecuteScriptAsync(script);
                task.ContinueWith(t =>
                {
                    int? parsed = null;
                    if (!t.IsFaulted && !t.IsCanceled && int.TryParse((t.Result ?? "").Trim(), out int val))
                    {
                        parsed = val;
                    }
                    if (!Control.IsDisposed)
                    {
                        try
                        {
                            Control.BeginInvoke(new Action(() =>
                            {
                                fallback.Stop();
                                fallback.Dispose();
                                fireOnce(parsed);
                            }));
                        }
                        catch { }
                    }
                });
            }
            catch
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce(null);
            }
        }

        public void ResetAndPushPreferencesJson(string snapshotJson, string updateJson, Action onPainted = null)
        {
            _pendingSnapshotJson = snapshotJson;
            _pendingUpdateJson = updateJson;
            if (!_isReady || _disposed || Control.IsDisposed || Control.CoreWebView2 == null)
            {
                onPainted?.Invoke();
                return;
            }
            string script = "if (window.__moveNowResetPreferencesView) { window.__moveNowResetPreferencesView(" + snapshotJson + ", " + updateJson + "); } else { if (window.__moveNowReceiveState) window.__moveNowReceiveState(" + snapshotJson + "); if (window.__moveNowReceiveUpdateState) window.__moveNowReceiveUpdateState(" + updateJson + "); }";
            if (onPainted == null)
            {
                Eval(script);
                return;
            }
            bool fired = false;
            Action fireOnce = () =>
            {
                if (fired) return;
                fired = true;
                onPainted();
            };
            var fallback = new System.Windows.Forms.Timer { Interval = 140 };
            fallback.Tick += (_, __) =>
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce();
            };
            fallback.Start();
            try
            {
                var task = Control.CoreWebView2.ExecuteScriptAsync(script);
                task.ContinueWith(_ =>
                {
                    if (!Control.IsDisposed)
                    {
                        try
                        {
                            Control.BeginInvoke(new Action(() =>
                            {
                                fallback.Stop();
                                fallback.Dispose();
                                fireOnce();
                            }));
                        }
                        catch { }
                    }
                });
            }
            catch
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce();
            }
        }

        public void ResetAndPushInsightsJson(string json, Action onPainted = null)
        {
            _pendingInsightsJson = json;
            if (!_isReady || _disposed || Control.IsDisposed || Control.CoreWebView2 == null)
            {
                onPainted?.Invoke();
                return;
            }
            string script = "window.__moveNowResetInsightsView ? window.__moveNowResetInsightsView(" + json + ") : (window.__moveNowReceiveInsights && window.__moveNowReceiveInsights(" + json + "));";
            if (onPainted == null)
            {
                Eval(script);
                return;
            }
            bool fired = false;
            Action fireOnce = () =>
            {
                if (fired) return;
                fired = true;
                onPainted();
            };
            var fallback = new System.Windows.Forms.Timer { Interval = 140 };
            fallback.Tick += (_, __) =>
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce();
            };
            fallback.Start();
            try
            {
                var task = Control.CoreWebView2.ExecuteScriptAsync(script);
                task.ContinueWith(_ =>
                {
                    if (!Control.IsDisposed)
                    {
                        try
                        {
                            Control.BeginInvoke(new Action(() =>
                            {
                                fallback.Stop();
                                fallback.Dispose();
                                fireOnce();
                            }));
                        }
                        catch { }
                    }
                });
            }
            catch
            {
                fallback.Stop();
                fallback.Dispose();
                fireOnce();
            }
        }

        public void PushPostcardJson(string json)
        {
            _pendingPostcardJson = json;
            if (_isReady) Eval("window.__moveNowReceivePostcard && window.__moveNowReceivePostcard(" + json + ");");
        }

        public void PushUpdateStateJson(string json)
        {
            _pendingUpdateJson = json;
            if (_isReady) Eval("window.__moveNowReceiveUpdateState && window.__moveNowReceiveUpdateState(" + json + ");");
        }

        public void PrepareFadeOut()
        {
            if (_isReady) Eval("window.__moveNowPrepareFadeOut && window.__moveNowPrepareFadeOut();");
        }

        public void StartThaw()
        {
            if (_isReady) Eval("window.__moveNowStartThaw && window.__moveNowStartThaw();");
        }

        public void SyncWorldEpoch(uint seed, long originMs)
        {
            if (_isReady) Eval($"window.__moveNowSyncWorldEpoch && window.__moveNowSyncWorldEpoch({seed}, {originMs});");
        }

        private void Eval(string script)
        {
            if (_disposed || Control.IsDisposed || Control.CoreWebView2 == null) return;
            try
            {
                _ = Control.CoreWebView2.ExecuteScriptAsync(script);
            }
            catch
            {
                // Ignore if tearing down
            }
        }

        public void Dispose()
        {
            _disposed = true;
            try
            {
                if (!Control.IsDisposed) Control.Dispose();
            }
            catch
            {
                // Ignore
            }
        }
    }
}
