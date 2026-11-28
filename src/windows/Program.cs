using System;
using System.IO;
using System.Linq;
using System.Threading;
using System.Windows.Forms;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            if (args != null && args.Any(a => string.Equals(a, "--self-test", StringComparison.OrdinalIgnoreCase)))
            {
                int code = RunSelfTest();
                Environment.Exit(code);
                return;
            }

            Application.ThreadException += (_, e) => AppendLog("ThreadException: " + e.Exception);
            AppDomain.CurrentDomain.UnhandledException += (_, e) => AppendLog("UnhandledException: " + e.ExceptionObject);

            bool createdNew;
            using (var mutex = new Mutex(true, @"Local\MoveNowDesktopCompanionMutex", out createdNew))
            using (var wakeEvent = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\MoveNowDesktopCompanionWake"))
            {
                if (!createdNew)
                {
                    try { wakeEvent.Set(); } catch { }
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using (var ctx = new TrayAppContext(wakeEvent))
                {
                    Application.Run(ctx);
                }
            }
        }

        private static int RunSelfTest()
        {
            string tempDir = Path.Combine(Path.GetTempPath(), "MoveNow-SelfTest-" + Guid.NewGuid().ToString("N"));
            try
            {
                Directory.CreateDirectory(tempDir);
                string baseUi = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "ui");
                string[] requiredPages =
                {
                    Path.Combine(baseUi, "views", "popover.html"),
                    Path.Combine(baseUi, "views", "preferences.html"),
                    Path.Combine(baseUi, "views", "insights.html"),
                    Path.Combine(baseUi, "views", "overlay.html"),
                    Path.Combine(baseUi, "views", "welcome.html")
                };
                foreach (string p in requiredPages)
                {
                    if (!File.Exists(p)) throw new FileNotFoundException("Missing UI file: " + p);
                }

                var eng = new EngineHost(tempDir);
                var tel = new TelemetryRecorder(tempDir);
                using (var mon = new ActivityMonitor(attachSystemEvents: false))
                {
                    var s = mon.Sample();
                    var prev = eng.CurrentSnapshot().Dict;
                    var res = eng.Tick(s);
                    tel.RecordTick(s, prev, res.Snapshot, res.Events);

                    var brk = eng.StartBreakNow(false);
                    if (brk.Snapshot.Value<string>("phase") != "resting")
                    {
                        throw new InvalidOperationException("Expected phase 'resting'");
                    }

                    string ins = tel.ExportInsightsJson(brk.Snapshot, s);
                    var parsedIns = JObject.Parse(ins);
                    if (parsedIns["labStatus"]?.Value<string>("platform") != "windows")
                    {
                        throw new InvalidOperationException("Expected windows labStatus platform");
                    }
                }

                if (UpdateManager.CompareVersions("0.2.0", "0.1.0") <= 0 ||
                    UpdateManager.CompareVersions("v0.1.0", "0.1.0") != 0 ||
                    UpdateManager.CompareVersions("0.1.0", "0.1.1") >= 0)
                {
                    throw new InvalidOperationException("Semver comparison check failed");
                }

                Console.WriteLine("SELF_TEST_OK");
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("SELF_TEST_FAIL: " + ex);
                return 1;
            }
            finally
            {
                try { if (Directory.Exists(tempDir)) Directory.Delete(tempDir, true); } catch { }
            }
        }

        public static void AppendLog(string message)
        {
            try
            {
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MoveNow");
                Directory.CreateDirectory(dir);
                string path = Path.Combine(dir, "MoveNow.log");
                if (File.Exists(path) && new FileInfo(path).Length > 65536)
                {
                    File.WriteAllText(path, "");
                }
                File.AppendAllText(path, $"[{DateTime.Now:O}] {message}{Environment.NewLine}");
            }
            catch
            {
                // Ignore logging failures
            }
        }
    }
}
