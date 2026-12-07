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
        private bool _isChecking;
        private string _availableUrl;
        private string _availableSha256;
        private bool _availableIsInstaller;

        public event Action<string> StateChanged;

        static UpdateManager()
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        }

        public UpdateManager()
        {
            _uiContext = SynchronizationContext.Current;
            var ver = Assembly.GetExecutingAssembly().GetName().Version;
            _currentVersion = ver != null ? $"{ver.Major}.{ver.Minor}.{ver.Build}" : "0.1.3";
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
            _status == "available" || _status == "downloading" || _status == "installing";

        public string LatestVersion => _latestVersion;

        public void StartAutoCheckIfEnabled(bool enabled)
        {
            _autoCheckEnabled = enabled;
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

            if (enabled && !was && ShouldAutoCheckNow())
            {
                _ = CheckForUpdatesAsync(false);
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

        public async Task InstallAvailableUpdateAsync()
        {
            if (_status != "available" || string.IsNullOrEmpty(_availableUrl)) return;

            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
            string stagingRoot = Path.Combine(Path.GetTempPath(), "MoveNow-Update-" + Process.GetCurrentProcess().Id);
            if (Directory.Exists(stagingRoot)) Directory.Delete(stagingRoot, true);
            Directory.CreateDirectory(stagingRoot);

            string ext = _availableIsInstaller ? ".exe" : ".zip";
            string targetFile = Path.Combine(stagingRoot, "MoveNow-update" + ext);
            UpdateState("downloading", downloadProgress: 0, message: $"正在下载 v{_latestVersion}…");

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
                                    PostToUi(() => UpdateState("downloading", downloadProgress: pct, message: $"正在下载 v{_latestVersion} ({pct}%)…"));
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
                        PostToUi(() => UpdateState("error", downloadProgress: 0, message: "安装包 SHA-256 校验未通过，已中止更新"));
                        return;
                    }
                }

                if (_availableIsInstaller)
                {
                    PostToUi(() =>
                    {
                        UpdateState("installing", downloadProgress: 100, message: "正在启动安装程序完成升级…");
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = targetFile,
                            Arguments = "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS",
                            UseShellExecute = true
                        });
                        Application.Exit();
                    });
                }
                else
                {
                    string extractedDir = Path.Combine(stagingRoot, "extracted");
                    ZipFile.ExtractToDirectory(targetFile, extractedDir);
                    string sourceRoot = FindMoveNowExeDir(extractedDir);
                    if (string.IsNullOrEmpty(sourceRoot))
                    {
                        TryDeleteDir(stagingRoot);
                        PostToUi(() => UpdateState("error", downloadProgress: 0, message: "更新包中未找到 MoveNow.exe"));
                        return;
                    }

                    int pid = Process.GetCurrentProcess().Id;
                    string cmdPath = Path.Combine(Path.GetTempPath(), $"movenow-update-{pid}.cmd");
                    string script =
                        "@echo off\r\n" +
                        $"set PID={pid}\r\n" +
                        ":waitloop\r\n" +
                        "tasklist /FI \"PID eq %PID%\" 2>NUL | find /I \"%PID%\" >NUL\r\n" +
                        "if not errorlevel 1 (\r\n" +
                        "  timeout /t 1 /nobreak >NUL\r\n" +
                        "  goto waitloop\r\n" +
                        ")\r\n" +
                        $"xcopy /E /Y /I \"{sourceRoot}\\*\" \"{baseDir}\\\" >NUL\r\n" +
                        $"start \"\" \"{Path.Combine(baseDir, "MoveNow.exe")}\"\r\n" +
                        $"rmdir /S /Q \"{stagingRoot}\" >NUL 2>&1\r\n" +
                        "del \"%~f0\" >NUL 2>&1\r\n";

                    File.WriteAllText(cmdPath, script, Encoding.ASCII);
                    PostToUi(() =>
                    {
                        UpdateState("installing", downloadProgress: 100, message: "正在替换并重启应用…");
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = "cmd.exe",
                            Arguments = "/c \"" + cmdPath + "\"",
                            WindowStyle = ProcessWindowStyle.Hidden,
                            CreateNoWindow = true,
                            UseShellExecute = false
                        });
                        Application.Exit();
                    });
                }
            }
            catch (Exception ex)
            {
                TryDeleteDir(stagingRoot);
                PostToUi(() => UpdateState("error", downloadProgress: 0, message: "更新失败：" + ex.Message));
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
                UpdateState("available", latestVersion: info.Version, downloadProgress: 0,
                    message: $"发现新版本 v{info.Version}", releaseUrl: info.ReleasePage);
            }
            else
            {
                _availableUrl = null;
                _availableSha256 = null;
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
