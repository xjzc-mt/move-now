# FEAT-001：「先忙完这阵」无压收尾、停手慢淡入自动封存与一步放松触发

- **改动域**：双端全栈 (串行)
- **涉及模块**：[`../src/ui/core/state-machine.js`](../src/ui/core/state-machine.js)、[`../src/ui/core/actions.js`](../src/ui/core/actions.js)、[`../src/ui/views/overlay.html`](../src/ui/views/overlay.html)、[`../src/ui/views/popover.html`](../src/ui/views/popover.html)、[`../src/ui/views/popover.css`](../src/ui/views/popover.css)、[`../src/ui/views/popover.js`](../src/ui/views/popover.js)、[`../src/ui/views/insights.js`](../src/ui/views/insights.js)、[`../src/macOS/OverlayController.swift`](../src/macOS/OverlayController.swift)、[`../src/macOS/AppDelegate.swift`](../src/macOS/AppDelegate.swift)、[`../src/macOS/TelemetryRecorder.swift`](../src/macOS/TelemetryRecorder.swift)、[`../src/windows/OverlayController.cs`](../src/windows/OverlayController.cs)、[`../src/windows/TrayAppContext.cs`](../src/windows/TrayAppContext.cs)、[`../src/windows/TelemetryRecorder.cs`](../src/windows/TelemetryRecorder.cs)、[`../tests/state-machine.test.mjs`](../tests/state-machine.test.mjs)
- **状态**：`待验收`（`需平滑重启 MoveNow`）

---

## 1. 问题 / 需求目标

原有 `再忙 5 分钟` + `连推 3 次转免打扰` 机制在实际办公中存在三处明显体感拧巴：
1. **固定 5 分钟切片制造催促压迫感**：手头在忙时无法预知还需几分钟，每 5 分钟弹窗打断一次让大脑时刻紧绷。
2. **忙完直接起身走人被误记为一直工作**：忙完收尾后若未专门点开菜单栏触发休息便起身离开（如接水、去洗手间 4～12 分钟），因未满 15 分钟重置线，既不会自动封存护屏，还会将离座时间全部计入连坐工作时长。
3. **提前起身手动触发路径多一层**：未到提醒点想顺手进入休息封存时，「点菜单栏图标 → 等弹窗 → 点立即放松一下」需两步瞄准点击，且缺少自然的一步手势透出。

---

## 2. 方案与边界

- **核心改法**：
  1. **「先忙完这阵」无压专注冗余期、全屏休息去按钮（方案 B）与旧逻辑清理**：仅在**非全屏**提醒面（15s 顶部预告胶囊、角落轻卡片、边缘呼吸条的定时提醒态）保留 `先忙完这阵` 按钮，**全屏休息遮罩（`resting`）不再放置「先忙完这阵」按钮**（进入全屏休息即纯粹放松，非严格模式仅保留 `ESC` 跳过/结束）；移除旧版 `SNOOZE_SEC = 5m` 固定倒计时与全套旧文案。点下 `先忙完这阵` 后给予 **20 分钟** 零弹窗专注冗余期（跨应用重启保留剩余冗余时长与推迟计数；双节律模式下 20m 护眼轻卡片推迟不消耗 60m 大休息推迟额度、也不阻塞 60m 大休息准点触发；手动触发休息后按 `ESC` 退出回到 `working` 并防 0.5s 瞬时复弹），若定时大休息连干满 20 分钟未离座再提醒一次，点第 **2 次** `先忙完这阵` 直接静默转入 1 小时免打扰。
  2. **停手满 `4 分钟` 极缓 `6 秒` 无感慢淡入封存 + 在座轻触无痕退回 + 离座账本回拨**：
     - 在「先忙完这阵」期间若无会议/投屏/全屏演示且键鼠连续静置满 **4 分钟**，双端以 **`6 秒` 非线性慢起雾曲线（前 3 秒仅至 ~25% 透明度，全程不抢键盘焦点、鼠标穿透 `click-through`）** 渐入 `sealed` 封存；
     - **在座防误伤**：在 `7 秒` 确认窗（`6s` 慢淡入 + `1s` 缓冲）内任意键鼠/滚轮轻触即瞬间无痕散雾退回，不丢按键、不记假休息、保留剩余冗余时间继续等待下一次停手 4 分钟；
     - **真离座自动归账**：满 `7 秒` 无人触碰则正式确认封存完成，清零本轮久坐并由双端 `TelemetryRecorder` 自动将前 4 分钟静置从工作/静看回拨归入 `restSec` 与 `away_seal` 离座回血记录（洞察旧文案 `顺延 5 分钟` / `顺延休息 5m` 同步清理为 `先忙完这阵`）。
  3. **菜单栏/托盘一步触发与原位自然透出**：macOS 支持 **右键单击**（及 `Option + 左键`）菜单栏图标一步进入休息，Windows 支持 **双击**（及 `Alt + 左键` / 中键）托盘图标一步进入休息；Popover「立即放松一下」按钮右侧零增高内联展示 `右键图标` `[⌥⌘R]`（Windows：`双击托盘` `[Ctrl+Alt+R]`），同步更新图标悬停 Tooltip。
- **明确不碰什么**：
  - 不改变默认 45m/45s 黄金节律、不改变正常休息结束后的 `8px` 唤醒手感、不破坏本地历史 `telemetry-v1.json` 旧记录读取兼容。

---

## 3. 怎么验收

- [ ] **「先忙完这阵」零催促与二次退让**：触发提醒后点击「先忙完这阵」，确认 Popover 显示 `等你忙完这阵` / `离座满 4 分钟自动封存`（收起重复的 `+15 分钟`），20 分钟内在座工作或停顿 1～3 分钟均无弹窗；满 20 分钟再点第 2 次直接进入 1 小时免打扰。
- [ ] **停手 4 分钟 6 秒慢淡入封存与在座无痕退回**：处于「先忙完这阵」时静置满 4 分钟，确认遮罩以 6 秒慢起雾不抢焦点淡入——前 7 秒内动键鼠则薄雾立即无痕退回且不重置连坐/不记休息；无人触碰满 7 秒则正式锁入 `sealed`、回拨 4 分钟记为离座回血并清零本轮计时。
- [ ] **一步立即放松与内联透出**：Popover 主按钮右侧内联显示 `右键图标` `⌥⌘R`（Windows 为 `双击托盘` `Ctrl+Alt+R`），右键单击 macOS 菜单栏图标直接一步进入休息遮罩。
- [ ] **自动化门禁**：跑通 `node --test tests/*.mjs` 全量单测与 `./scripts/build.sh` 宿主构建自检。

---

## 4. 交接与验收简记

### 施工交接（2026-12-11）
- 已按方案 B 移除全屏休息遮罩中的「先忙完这阵」按钮（仅在 15s 预告条、角落轻卡片与边缘呼吸条的定时提醒态保留），补齐「先忙完这阵」剩余时长与推迟计数跨应用重启持久化、双节律 20m 护眼推迟与 60m 大休息额度隔离，以及手动触发休息按 `ESC` 退出恢复 `working` 且防 0.5s 瞬时复弹，同步保留停手满 4 分钟 6 秒不抢焦点慢淡入封存与右键/双击图标一步放松。
- 36 项自动化单测（`node --test tests/*.mjs`）与 `./scripts/build.sh` 宿主构建自检全绿，平滑退出旧实例并覆盖重启新版宿主后生效。

_待独立验收追加_
