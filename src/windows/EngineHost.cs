using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Reflection;
using Jint;
using Microsoft.Win32;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace MoveNow.Windows
{
    internal sealed class EngineEvent
    {
        public string Type { get; set; }
        public JObject Payload { get; set; }
    }

    internal sealed class EngineStepResult
    {
        public JObject Snapshot { get; set; }
        public string SnapshotJson { get; set; }
        public List<EngineEvent> Events { get; set; }
    }

    internal sealed class EngineHost
    {
        private readonly object _sync = new object();
        private readonly Engine _js;
        private readonly string _settingsPath;
        private PersistedStore _persisted;

        private sealed class PersistedStore
        {
            public Dictionary<string, object> Settings { get; set; } = new Dictionary<string, object>();
            public string StatsDay { get; set; } = "";
            public int StatsCount { get; set; }
        }

        public EngineHost(string customDataDir = null)
        {
            string dataDir = customDataDir ?? Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MoveNow"
            );
            Directory.CreateDirectory(dataDir);
            _settingsPath = Path.Combine(dataDir, "settings-v1.json");
            _persisted = LoadPersisted();

            string uiCoreDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "ui", "core");
            string actionsPath = Path.Combine(uiCoreDir, "actions.js");
            string smPath = Path.Combine(uiCoreDir, "state-machine.js");
            if (!File.Exists(actionsPath) || !File.Exists(smPath))
            {
                throw new FileNotFoundException("Missing ui/core/actions.js or state-machine.js");
            }

            string actionsSource = File.ReadAllText(actionsPath);
            string smSource = File.ReadAllText(smPath);

            _js = new Engine(cfg => cfg.AllowClr(false));
            _js.Execute(actionsSource);
            _js.Execute(smSource);

            string settingsJson = JsonConvert.SerializeObject(_persisted.Settings ?? new Dictionary<string, object>());
            string todayKey = DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            int restoredCount = string.Equals(_persisted.StatsDay, todayKey, StringComparison.Ordinal)
                ? _persisted.StatsCount
                : 0;

            string initScript =
                "(function(){ var eng = MoveNowStateMachine.createEngine(" + settingsJson + ", { dayKey: '" + todayKey + "', todayBreakCount: " + restoredCount + " }); globalThis.__moveNowEngine = eng; })();";
            _js.Execute(initScript);
        }

        public EngineStepResult Tick(SensorReading sensor)
        {
            string sensorJson = JsonConvert.SerializeObject(sensor.ToEngineDictionary());
            return CallEngine("globalThis.__moveNowEngine.tick(" + sensorJson + ")");
        }

        public EngineStepResult Snooze() => CallEngine("globalThis.__moveNowEngine.snooze()");
        public EngineStepResult HandleEscKey() => CallEngine("globalThis.__moveNowEngine.handleEscKey()");
        public EngineStepResult StartBreakNow(bool isPreview) =>
            CallEngine("globalThis.__moveNowEngine.startBreakNow({ isPreview: " + (isPreview ? "true" : "false") + " })");
        public EngineStepResult ToggleDnd(bool? force = null) =>
            force.HasValue
                ? CallEngine("globalThis.__moveNowEngine.toggleDnd(" + (force.Value ? "true" : "false") + ")")
                : CallEngine("globalThis.__moveNowEngine.toggleDnd()");
        public EngineStepResult SetDndDuration(string preset)
        {
            string safe = (preset ?? "60").Replace("'", "");
            return CallEngine("globalThis.__moveNowEngine.setDndDuration('" + safe + "')");
        }
        public EngineStepResult ExtendCurrentCycle(int minutes) =>
            CallEngine("globalThis.__moveNowEngine.extendCurrentCycle(" + minutes + ")");
        public EngineStepResult ResetCurrentCycle() =>
            CallEngine("globalThis.__moveNowEngine.resetCurrentCycle()");
        public EngineStepResult WakeFromReturn() =>
            CallEngine("globalThis.__moveNowEngine.wakeFromReturn()");

        public EngineStepResult UpdateSettings(JObject patch)
        {
            string patchJson = patch != null ? patch.ToString(Formatting.None) : "{}";
            var res = CallEngine("globalThis.__moveNowEngine.updateSettings(" + patchJson + ")");
            PersistSettingsAndSideEffects(res, patch);
            return res;
        }

        public EngineStepResult CompleteOnboarding(JObject patch)
        {
            string patchJson = patch != null ? patch.ToString(Formatting.None) : "{}";
            var res = CallEngine("globalThis.__moveNowEngine.completeOnboarding(" + patchJson + ")");
            PersistSettingsAndSideEffects(res, patch);
            return res;
        }

        public void SetHoveringSnooze(bool hovering)
        {
            lock (_sync)
            {
                _js.Execute("globalThis.__moveNowEngine.setHoveringSnooze(" + (hovering ? "true" : "false") + ")");
            }
        }

        public (JObject Dict, string Json) CurrentSnapshot()
        {
            lock (_sync)
            {
                string json = _js.Evaluate("JSON.stringify(globalThis.__moveNowEngine.getSnapshot())").AsString();
                var dict = string.IsNullOrEmpty(json) ? new JObject() : JObject.Parse(json);
                return (dict, json ?? "{}");
            }
        }

        private EngineStepResult CallEngine(string expr)
        {
            lock (_sync)
            {
                string raw = _js.Evaluate("JSON.stringify(" + expr + ")").AsString();
                var parsed = string.IsNullOrEmpty(raw) ? new JObject() : JObject.Parse(raw);
                var snapshot = parsed["snapshot"] as JObject ?? new JObject();
                string snapshotJson = snapshot.ToString(Formatting.None);

                var eventsList = new List<EngineEvent>();
                if (parsed["events"] is JArray arr)
                {
                    foreach (var token in arr)
                    {
                        if (token is JObject obj)
                        {
                            eventsList.Add(new EngineEvent
                            {
                                Type = obj.Value<string>("type") ?? "",
                                Payload = obj
                            });
                        }
                    }
                }

                string dayKey = snapshot.Value<string>("dayKey");
                int? breakCount = snapshot["todayBreakCount"]?.Value<int?>();
                if (!string.IsNullOrEmpty(dayKey) && breakCount.HasValue)
                {
                    if (_persisted.StatsDay != dayKey || _persisted.StatsCount != breakCount.Value)
                    {
                        _persisted.StatsDay = dayKey;
                        _persisted.StatsCount = breakCount.Value;
                        SavePersisted();
                    }
                }

                return new EngineStepResult
                {
                    Snapshot = snapshot,
                    SnapshotJson = snapshotJson,
                    Events = eventsList
                };
            }
        }

        private void PersistSettingsAndSideEffects(EngineStepResult res, JObject patch)
        {
            if (res.Snapshot["settings"] is JObject settingsObj)
            {
                _persisted.Settings = settingsObj.ToObject<Dictionary<string, object>>() ?? new Dictionary<string, object>();
                SavePersisted();
            }
            if (patch != null && patch.TryGetValue("launchAtLogin", out var token))
            {
                UpdateLaunchAtLogin(token.Value<bool>());
            }
        }

        private static void UpdateLaunchAtLogin(bool enabled)
        {
            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true))
                {
                    if (key == null) return;
                    if (enabled)
                    {
                        string exe = Assembly.GetExecutingAssembly().Location;
                        key.SetValue("MoveNow", "\"" + exe + "\"");
                    }
                    else
                    {
                        key.DeleteValue("MoveNow", false);
                    }
                }
            }
            catch
            {
                // Ignore restricted registry environments
            }
        }

        private PersistedStore LoadPersisted()
        {
            try
            {
                if (File.Exists(_settingsPath))
                {
                    string json = File.ReadAllText(_settingsPath);
                    var loaded = JsonConvert.DeserializeObject<PersistedStore>(json);
                    if (loaded != null) return loaded;
                }
            }
            catch
            {
                // Start clean on corrupt config
            }
            return new PersistedStore();
        }

        private void SavePersisted()
        {
            try
            {
                string json = JsonConvert.SerializeObject(_persisted, Formatting.Indented);
                string tmp = _settingsPath + ".tmp";
                File.WriteAllText(tmp, json);
                if (File.Exists(_settingsPath)) File.Delete(_settingsPath);
                File.Move(tmp, _settingsPath);
            }
            catch
            {
                // Non-fatal
            }
        }
    }
}
