using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class UpdateManager
    {
        private const string LatestManifestUrl = "https://github.com/xjzc-mt/move-now/releases/latest/download/latest.json";
        private const string LatestApiUrl = "https://api.github.com/repos/xjzc-mt/move-now/releases/latest";
        private const string DefaultReleasePage = "https://github.com/xjzc-mt/move-now/releases/latest";
        private const long CheckIntervalSec = 12 * 3600;

        private readonly SynchronizationContext _uiContext;
        private readonly string _metaPath;
        private readonly HttpClient _http;
        private readonly System.Windows.Forms.Timer _autoTimer;

        private string _currentVersion;
        private string _status = "idle";
        private string _latestVersion;
        private int _downloadProgress;
        private string _message = "";
        private string _releaseUrl = DefaultReleasePage;

        private bool _autoCheckEnabled = true;
        private bool _autoInstallEnabled = true;
        private bool _isChecking;
        private bool _applyImmediatelyWhenReady;
        private string _availableUrl;
        private string _availableSha256;
        private bool _availableIsInstaller;
        private string _stagedRootDir;
        private string _stagedTargetPath;
        private string _stagedVersion;
        private bool _stagedIsInstaller;

        public event Action<string> StateChanged;
        public Action OnPrepareForRestart;

        static UpdateManager()
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        }

        public UpdateManager()
        {
            _uiContext = SynchronizationContext.Current;
            var ver = Assembly.GetExecutingAssembly().GetName().Version;
            _currentVersion = ver != null ? $"{ver.Major}.{ver.Minor}.{ver.Build}" : "0.1.4";
            _latestVersion = _currentVersion;

            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MoveNow");
            Directory.CreateDirectory(dir);
            _metaPath = Path.Combine(dir, "updater-v1.json");

            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
            _http.DefaultRequestHeaders.UserAgent.ParseAdd("MoveNow-Windows/" + _currentVersion);

            _autoTimer = new System.Windows.Forms.Timer { Interval = 60 * 60 * 1000 };
            _autoTimer.Tick += (_, __) =>
            {
                if (_autoCheckEnabled && ShouldAutoCheckNow())
                {
                    _ = CheckForUpdatesAsync(false);
                }
            };
        }

        public string CurrentStateJson()
        {
            return JsonConvert.SerializeObject(new
            {
                currentVersion = _currentVersion,
                status = _status,
                latestVersion = _latestVersion,
                downloadProgress = _downloadProgress,
                message = _message,
                releaseUrl = _releaseUrl
            });
        }

        public bool HasUpdateAvailable =>
            _status == "available" || _status == "downloading" || _status == "ready" || _status == "installing";

        public bool IsReadyForIdleAutoInstall =>
            _autoCheckEnabled && _autoInstallEnabled && _status == "ready";

        public string LatestVersion => _latestVersion;

        public void StartAutoCheckIfEnabled(bool enabled, bool autoInstall = true)
        {
            _autoCheckEnabled = enabled;
            _autoInstallEnabled = autoInstall;
            if (enabled)
            {
                _autoTimer.Start();
                if (ShouldAutoCheckNow())
                {
                    Task.Delay(TimeSpan.FromSeconds(10)).ContinueWith(_ =>
                    {
                        PostToUi(() =>
                        {
                            if (_autoCheckEnabled && ShouldAutoCheckNow())
                            {
                                _ = CheckForUpdatesAsync(false);
                            }
                        });
                    });
                }
            }
            else
            {
                _autoTimer.Stop();
            }
        }

        public void SetAutoCheckEnabled(bool enabled)
        {
            bool was = _autoCheckEnabled;
            _autoCheckEnabled = enabled;
            if (enabled) _autoTimer.Start();
            else _autoTimer.Stop();

            if (enabled && !was)
            {
                if (_status == "available" && _autoInstallEnabled && CanSilentAutoStage())
                {
                    _ = DownloadAndStageAsync(applyImmediately: false);
                    return;
                }
                if (ShouldAutoCheckNow())
                {
                    _ = CheckForUpdatesAsync(false);
                }
            }
        }

        public void SetAutoInstallEnabled(bool enabled)
        {
            bool was = _autoInstallEnabled;
            _autoInstallEnabled = enabled;
            if (enabled && !was && _autoCheckEnabled && _status == "available" && CanSilentAutoStage())
            {
                _ = DownloadAndStageAsync(applyImmediately: false);
            }
        }

        public async Task CheckForUpdatesAsync(bool manual)
        {
            if (_isChecking || _status == "downloading" || _status == "installing") return;
            _isChecking = true;
            if (manual) UpdateState("checking", message: "正在检查更新…");

            try
            {
                var info = await FetchLatestReleaseInfoAsync().ConfigureAwait(false);
                SaveLastCheckEpoch();
                PostToUi(() => ApplyFetchedRelease(info, manual));
            }
            catch
            {
                PostToUi(() =>
                {
                    if (manual)
                    {
                        UpdateState("error", message: "检查更新失败，请确认网络或前往 GitHub 下载");
                    }
                    else if (_status == "checking")
                    {
                        UpdateState("idle", message: "");
                    }
                });
            }
            finally
            {
                _isChecking = false;
            }
        }

        public Task InstallAvailableUpdateAsync()
        {
            if (_status == "ready")
            {
                ApplyStagedUpdateNow();
                return Task.CompletedTask;
            }
            if (_status == "downloading")
            {
                _applyImmediatelyWhenReady = true;
                return Task.CompletedTask;
            }
            if ((_status != "available" && _status != "error") || string.IsNullOrEmpty(_availableUrl))
            {
                return Task.CompletedTask;
            }
            return DownloadAndStageAsync(applyImmediately: true);
        }

        private bool CanSilentAutoStage()
        {
            if (_availableIsInstaller) return true;
            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            return IsDirectoryWritable(baseDir);
        }

        private static bool IsDirectoryWritable(string dirPath)
        {
            try
            {
                string probe = Path.Combine(dirPath, ".movenow-write-test-" + Guid.NewGuid().ToString("N"));
                File.WriteAllText(probe, "");
                File.Delete(probe);
                return true;
            }
            catch
            {
                return false;
            }
        }

        private void ClearStagedMetadata()
        {
            _stagedRootDir = null;
            _stagedTargetPath = null;
            _stagedVersion = null;
            _stagedIsInstaller = false;
        }

        private bool HasValidStagedPayload(string version)
        {
            if (_stagedVersion != version || string.IsNullOrEmpty(_stagedTargetPath) || string.IsNullOrEmpty(_stagedRootDir))
            {
                return false;
            }
            if (_stagedIsInstaller)
            {
                return File.Exists(_stagedTargetPath);
            }
            return Directory.Exists(_stagedTargetPath) && File.Exists(Path.Combine(_stagedTargetPath, "MoveNow.exe"));
        }

        private async Task DownloadAndStageAsync(bool applyImmediately)
        {
            if (string.IsNullOrEmpty(_availableUrl)) return;
            if (_status == "downloading" || _status == "installing")
            {
                if (applyImmediately) _applyImmediatelyWhenReady = true;
                return;
            }

            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            if (!_availableIsInstaller && !IsDirectoryWritable(baseDir))
            {
                if (applyImmediately)
                {
                    UpdateState("error", downloadProgress: 0, message: "当前目录只读无法覆盖更新，请移至可写目录或前往手动下载");
                }
                return;
            }

            _applyImmediatelyWhenReady = applyImmediately;
            string stagingRoot = Path.Combine(Path.GetTempPath(), "MoveNow-Update-" + Process.GetCurrentProcess().Id);
            TryDeleteDir(stagingRoot);
            Directory.CreateDirectory(stagingRoot);

            string ext = _availableIsInstaller ? ".exe" : ".zip";
            string targetFile = Path.Combine(stagingRoot, "MoveNow-update" + ext);
            string targetVer = _latestVersion;
            bool isInstaller = _availableIsInstaller;
            UpdateState("downloading", downloadProgress: 0, message: $"正在下载 v{targetVer}…");

            try
            {
                using (var resp = await _http.GetAsync(_availableUrl, HttpCompletionOption.ResponseHeadersRead).ConfigureAwait(false))
                {
                    resp.EnsureSuccessStatusCode();
                    long total = resp.Content.Headers.ContentLength ?? -1;
                    long read = 0;
                    int lastPct = 0;
                    using (var src = await resp.Content.ReadAsStreamAsync().ConfigureAwait(false))
                    using (var dst = File.Create(targetFile))
                    {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = await src.ReadAsync(buf, 0, buf.Length).ConfigureAwait(false)) > 0)
                        {
                            await dst.WriteAsync(buf, 0, n).ConfigureAwait(false);
                            read += n;
                            if (total > 0)
                            {
                                int pct = Math.Max(0, Math.Min(99, (int)(read * 100 / total)));
                                if (pct != lastPct)
                                {
                                    lastPct = pct;
                                    PostToUi(() => UpdateState("downloading", downloadProgress: pct, message: $"正在下载 v{targetVer} ({pct}%)…"));
                                }
                            }
                        }
                    }
                }

                if (!string.IsNullOrEmpty(_availableSha256))
                {
                    string actual = ComputeSha256Hex(targetFile);
                    if (!string.Equals(actual, _availableSha256.Trim(), StringComparison.OrdinalIgnoreCase))
                    {
                        TryDeleteDir(stagingRoot);
                        PostToUi(() =>
                        {
                            _applyImmediatelyWhenReady = false;
                            ClearStagedMetadata();
                            UpdateState("error", downloadProgress: 0, message: "安装包 SHA-256 校验未通过，已中止更新");
                        });
                        return;
                    }
                }

                string stagedTarget;
                if (isInstaller)
                {
                    stagedTarget = targetFile;
                }
                else
                {
                    string extractedDir = Path.Combine(stagingRoot, "extracted");
                    ZipFile.ExtractToDirectory(targetFile, extractedDir);
                    try { File.Delete(targetFile); } catch { }
                    string sourceRoot = FindMoveNowExeDir(extractedDir);
                    if (string.IsNullOrEmpty(sourceRoot))
                    {
                        TryDeleteDir(stagingRoot);
                        PostToUi(() => FailDownload("更新包中未找到 MoveNow.exe", forceError: true));
                        return;
                    }
                    stagedTarget = sourceRoot;
                }

                PostToUi(() =>
                {
                    bool shouldInstallNow = _applyImmediatelyWhenReady;
                    _applyImmediatelyWhenReady = false;
                    _stagedRootDir = stagingRoot;
                    _stagedTargetPath = stagedTarget;
                    _stagedVersion = targetVer;
                    _stagedIsInstaller = isInstaller;

                    if (shouldInstallNow)
                    {
                        ApplyStagedUpdateNow();
                    }
                    else
                    {
                        UpdateState("ready", downloadProgress: 100, message: $"新版本 v{targetVer} 已就绪，将在静置时自动完成更新");
                    }
                });
            }
            catch (Exception ex)
            {
                TryDeleteDir(stagingRoot);
                PostToUi(() => FailDownload("更新失败：" + ex.Message, forceError: false));
            }
        }

        private void FailDownload(string msg, bool forceError)
        {
            bool showErr = _applyImmediatelyWhenReady || forceError;
            _applyImmediatelyWhenReady = false;
            ClearStagedMetadata();
            if (showErr)
            {
                UpdateState("error", downloadProgress: 0, message: msg);
            }
            else if (!string.IsNullOrEmpty(_availableUrl))
            {
                UpdateState("available", downloadProgress: 0, message: $"发现新版本 v{_latestVersion}");
            }
            else
            {
                UpdateState("idle", downloadProgress: 0, message: "");
            }
        }

        public void ApplyStagedUpdateNow()
        {
            if (_status == "installing") return;
            if (!HasValidStagedPayload(_stagedVersion))
            {
                ClearStagedMetadata();
                if (!string.IsNullOrEmpty(_availableUrl))
                {
                    UpdateState("available", downloadProgress: 0, message: $"发现新版本 v{_latestVersion}");
                    _ = DownloadAndStageAsync(applyImmediately: true);
                }
                return;
            }

            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            int pid = Process.GetCurrentProcess().Id;
            string cmdPath = Path.Combine(Path.GetTempPath(), $"movenow-update-{pid}.cmd");
            string script;

            if (_stagedIsInstaller)
            {
                script =
                    "@echo off\r\n" +
                    $"set PID={pid}\r\n" +
                    ":waitloop\r\n" +
                    "tasklist /FI \"PID eq %PID%\" 2>NUL | find /I \"%PID%\" >NUL\r\n" +
                    "if not errorlevel 1 (\r\n" +
                    "  timeout /t 1 /nobreak >NUL\r\n" +
                    "  goto waitloop\r\n" +
                    ")\r\n" +
                    $"\"{_stagedTargetPath}\" /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS\r\n" +
                    $"rmdir /S /Q \"{_stagedRootDir}\" >NUL 2>&1\r\n" +
                    "del \"%~f0\" >NUL 2>&1\r\n";
            }
            else
            {
                script =
                    "@echo off\r\n" +
                    $"set PID={pid}\r\n" +
                    ":waitloop\r\n" +
                    "tasklist /FI \"PID eq %PID%\" 2>NUL | find /I \"%PID%\" >NUL\r\n" +
                    "if not errorlevel 1 (\r\n" +
                    "  timeout /t 1 /nobreak >NUL\r\n" +
                    "  goto waitloop\r\n" +
                    ")\r\n" +
                    $"xcopy /E /Y /I \"{_stagedTargetPath}\\*\" \"{baseDir}\\\" >NUL\r\n" +
                    $"start \"\" \"{Path.Combine(baseDir, "MoveNow.exe")}\"\r\n" +
                    $"rmdir /S /Q \"{_stagedRootDir}\" >NUL 2>&1\r\n" +
                    "del \"%~f0\" >NUL 2>&1\r\n";
            }

            try
            {
                File.WriteAllText(cmdPath, script, Encoding.Default);
                UpdateState("installing", downloadProgress: 100, message: "正在替换并重启应用…");
                Process.Start(new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = "/c \"" + cmdPath + "\"",
                    WindowStyle = ProcessWindowStyle.Hidden,
                    CreateNoWindow = true,
                    UseShellExecute = false
                });
                if (OnPrepareForRestart != null)
                {
                    OnPrepareForRestart();
                }
                else
                {
                    Application.Exit();
                }
            }
            catch (Exception ex)
            {
                UpdateState("error", downloadProgress: 0, message: "启动更新脚本失败：" + ex.Message);
            }
        }

        private sealed class ReleaseInfo
        {
            public string Version;
            public string DownloadUrl;
            public string Sha256;
            public bool IsInstaller;
            public string ReleasePage;
        }

        private async Task<ReleaseInfo> FetchLatestReleaseInfoAsync()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            bool isInstalled = File.Exists(Path.Combine(baseDir, "unins000.exe"));

            try
            {
                string raw = await _http.GetStringAsync(LatestManifestUrl).ConfigureAwait(false);
                var obj = JObject.Parse(raw);
                string ver = NormalizeVersion(obj.Value<string>("version") ?? "");
                string relUrl = obj.Value<string>("releaseUrl") ?? DefaultReleasePage;
                var plats = obj["platforms"] as JObject;
                JObject winEntry = null;
                bool useInstaller = isInstalled;
                if (plats != null)
                {
                    if (isInstalled)
                    {
                        winEntry = plats["windows-x64-installer"] as JObject ?? plats["windows-x64-portable"] as JObject;
                        useInstaller = plats["windows-x64-installer"] != null;
                    }
                    else
                    {
                        winEntry = plats["windows-x64-portable"] as JObject ?? plats["windows-x64-installer"] as JObject;
                        useInstaller = plats["windows-x64-portable"] == null && plats["windows-x64-installer"] != null;
                    }
                }
                string url = winEntry?.Value<string>("url");
                if (!string.IsNullOrEmpty(url))
                {
                    return new ReleaseInfo
                    {
                        Version = ver,
                        DownloadUrl = url,
                        Sha256 = winEntry.Value<string>("sha256"),
                        IsInstaller = useInstaller,
                        ReleasePage = relUrl
                    };
                }
            }
            catch
            {
                // Fallback to GitHub REST API
            }

            string apiRaw = await _http.GetStringAsync(LatestApiUrl).ConfigureAwait(false);
            var rel = JObject.Parse(apiRaw);
            string tag = NormalizeVersion(rel.Value<string>("tag_name") ?? "");
            string htmlUrl = rel.Value<string>("html_url") ?? DefaultReleasePage;
            var assets = rel["assets"] as JArray ?? new JArray();

            string installerUrl = null;
            string portableUrl = null;
            foreach (var tok in assets)
            {
                string name = (tok["name"]?.Value<string>() ?? "").ToLowerInvariant();
                string dl = tok["browser_download_url"]?.Value<string>();
                if (string.IsNullOrEmpty(dl)) continue;
                if (name.Contains("windows") && name.EndsWith("-setup.exe")) installerUrl = dl;
                else if (name.Contains("windows") && name.EndsWith("-portable.zip")) portableUrl = dl;
            }

            bool pickInstaller = isInstalled ? !string.IsNullOrEmpty(installerUrl) : string.IsNullOrEmpty(portableUrl);
            string chosenUrl = pickInstaller ? installerUrl : portableUrl;
            if (string.IsNullOrEmpty(chosenUrl)) throw new FileNotFoundException("No Windows release asset found");

            return new ReleaseInfo
            {
                Version = tag,
                DownloadUrl = chosenUrl,
                Sha256 = null,
                IsInstaller = pickInstaller,
                ReleasePage = htmlUrl
            };
        }

        private void ApplyFetchedRelease(ReleaseInfo info, bool manual)
        {
            if (CompareVersions(info.Version, _currentVersion) > 0)
            {
                _availableUrl = info.DownloadUrl;
                _availableSha256 = info.Sha256;
                _availableIsInstaller = info.IsInstaller;
                if (_status == "ready" && HasValidStagedPayload(info.Version))
                {
                    UpdateState("ready", latestVersion: info.Version, downloadProgress: 100,
                        message: $"新版本 v{info.Version} 已就绪，将在静置时自动完成更新", releaseUrl: info.ReleasePage);
                    return;
                }
                ClearStagedMetadata();
                UpdateState("available", latestVersion: info.Version, downloadProgress: 0,
                    message: $"发现新版本 v{info.Version}", releaseUrl: info.ReleasePage);
                if (_autoCheckEnabled && _autoInstallEnabled && CanSilentAutoStage())
                {
                    _ = DownloadAndStageAsync(applyImmediately: false);
                }
            }
            else
            {
                _availableUrl = null;
                _availableSha256 = null;
                ClearStagedMetadata();
                if (manual)
                {
                    UpdateState("up_to_date", latestVersion: info.Version, downloadProgress: 0,
                        message: $"当前 v{_currentVersion} 已是最新版本", releaseUrl: info.ReleasePage);
                }
                else if (_status == "checking")
                {
                    UpdateState("idle", message: "");
                }
            }
        }

        private void UpdateState(string status, string latestVersion = null, int? downloadProgress = null, string message = null, string releaseUrl = null)
        {
            _status = status;
            if (latestVersion != null) _latestVersion = latestVersion;
            if (downloadProgress.HasValue) _downloadProgress = downloadProgress.Value;
            if (message != null) _message = message;
            if (releaseUrl != null) _releaseUrl = releaseUrl;
            StateChanged?.Invoke(CurrentStateJson());
        }

        private void PostToUi(Action act)
        {
            if (_uiContext != null) _uiContext.Post(_ => act(), null);
            else act();
        }

        private bool ShouldAutoCheckNow()
        {
            long last = LoadLastCheckEpoch();
            long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            return (now - last) >= CheckIntervalSec;
        }

        private long LoadLastCheckEpoch()
        {
            try
            {
                if (!File.Exists(_metaPath)) return 0;
                var obj = JObject.Parse(File.ReadAllText(_metaPath));
                return obj.Value<long?>("lastCheckEpoch") ?? 0;
            }
            catch
            {
                return 0;
            }
        }

        private void SaveLastCheckEpoch()
        {
            try
            {
                var obj = new JObject { ["lastCheckEpoch"] = DateTimeOffset.UtcNow.ToUnixTimeSeconds() };
                File.WriteAllText(_metaPath, obj.ToString(Formatting.None));
            }
            catch
            {
                // Ignore
            }
        }

        private static string ComputeSha256Hex(string filePath)
        {
            using (var sha = SHA256.Create())
            using (var fs = File.OpenRead(filePath))
            {
                byte[] hash = sha.ComputeHash(fs);
                var sb = new StringBuilder(hash.Length * 2);
                foreach (byte b in hash) sb.Append(b.ToString("x2"));
                return sb.ToString();
            }
        }

        private static string FindMoveNowExeDir(string dir)
        {
            if (File.Exists(Path.Combine(dir, "MoveNow.exe"))) return dir;
            foreach (var sub in Directory.GetDirectories(dir))
            {
                if (File.Exists(Path.Combine(sub, "MoveNow.exe"))) return sub;
            }
            return null;
        }

        private static void TryDeleteDir(string dir)
        {
            try { if (Directory.Exists(dir)) Directory.Delete(dir, true); } catch { }
        }

        public static string NormalizeVersion(string raw)
        {
            string s = (raw ?? "").Trim().TrimStart('v', 'V');
            int dash = s.IndexOf('-');
            if (dash >= 0) s = s.Substring(0, dash);
            return string.IsNullOrEmpty(s) ? "0.0.0" : s;
        }

        public static int CompareVersions(string a, string b)
        {
            int[] Parse(string s)
            {
                string[] parts = NormalizeVersion(s).Split('.');
                return new[]
                {
                    parts.Length > 0 && int.TryParse(parts[0], out var p0) ? p0 : 0,
                    parts.Length > 1 && int.TryParse(parts[1], out var p1) ? p1 : 0,
                    parts.Length > 2 && int.TryParse(parts[2], out var p2) ? p2 : 0
                };
            }
            var pa = Parse(a);
            var pb = Parse(b);
            for (int i = 0; i < 3; i++)
            {
                if (pa[i] > pb[i]) return 1;
                if (pa[i] < pb[i]) return -1;
            }
            return 0;
        }
    }
}
