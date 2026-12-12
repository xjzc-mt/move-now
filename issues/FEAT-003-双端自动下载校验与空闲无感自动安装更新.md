# FEAT-003：双端自动下载校验与空闲无感自动安装更新

- **改动域**：双端全栈 (串行)
- **涉及模块**：[`../src/ui/core/state-machine.js`](../src/ui/core/state-machine.js)、[`../src/ui/views/preferences.html`](../src/ui/views/preferences.html)、[`../src/ui/views/preferences.css`](../src/ui/views/preferences.css)、[`../src/ui/views/preferences.js`](../src/ui/views/preferences.js)、[`../src/ui/views/popover.js`](../src/ui/views/popover.js)、[`../src/macOS/UpdateManager.swift`](../src/macOS/UpdateManager.swift)、[`../src/macOS/AppDelegate.swift`](../src/macOS/AppDelegate.swift)、[`../src/windows/UpdateManager.cs`](../src/windows/UpdateManager.cs)、[`../src/windows/TrayAppContext.cs`](../src/windows/TrayAppContext.cs)
- **状态**：`待验收`（`需平滑重启 MoveNow`）

---

## 1. 问题 / 需求目标

既有更新器（`autoCheckUpdates`）仅支持后台定时检查并在发现新版本后停在 `available` 态等待用户手动点击升级按钮，缺少**后台静默下载校验预备 + 趁桌面空闲无感完成安装重启**的全自动闭环；同时 Windows 端更新退出时直接调用 `Application.Exit()` 未走 `ExitApplication()` 显式冲刷运行进度与统计账本。

---

## 2. 方案与边界

- **核心改法**：
  1. **偏好设置双开关（零高度增量、零冗余副标题）**：将偏好设置底部单行「自动检查更新」升级为与上方一致的左右双列开关「自动检查更新」+「自动安装更新」（`autoCheckUpdates` / `autoInstallUpdates`，经主理人确认默认均开启；当 `autoCheckUpdates` 关闭时，`autoInstallUpdates` 联动置灰不触发后台下载）。
  2. **两段式懂分寸无感更新（双端对齐）**：
     - **第一阶段（后台静默下载、SHA-256 校验与预解压就绪 `ready`）**：检测到新版本且目标安装目录可写、开启 `autoInstallUpdates` 时，自动在后台下载更新包、完成 `SHA-256` 校验并预解压就绪进入 `status = "ready"`（只读 `.dmg` 挂载等不可写环境不弹报错打扰，仅保留 `available` 供手动查看）。
     - **第二阶段（静置 45 秒无遮罩无弹窗时无感替换重启 + 手动即刻重启）**：处于 `ready` 态时，**严禁在打字操作中、任何面板/设置/洞察/引导窗开启时、或 `pre_alert` / `resting` / `sealed` 护屏期间强行闪断重启**；仅当处于普通工作/待机态（`working` | `waiting_activity`）、无任何可见应用窗口且键鼠连续静置满 **45 秒**时，先显式冲刷 `EngineHost` 连坐进度与 `TelemetryRecorder` 统计数据落盘，再静默执行脚本替换并自动拉起新版应用（用户亦可随时点击状态面板升级胶囊或偏好设置底部按钮立即重启完成更新）。
  3. **Windows 更新退出前完整落盘**：补齐 Windows `UpdateManager` 重启前的宿主持久化回调，确保 `_engineHost.FlushPersistence()` 与 `_telemetryRecorder.FlushNow()` 在退出替换前 100% 落盘，与 macOS `applicationWillTerminate` 完全对齐。
- **明确不碰什么**：
  - 不新增任何打断用户的系统弹窗或更新提醒横幅；不改变偏好设置窗口外部尺寸（高度 `0px` 变化）。

---

## 3. 怎么验收

- [ ] **偏好设置双开关与联动**：打开偏好设置底部，确认「自动检查更新」与「自动安装更新」左右双列排布、默认开启且窗口总高度无变化；关闭「自动检查更新」时「自动安装更新」联动置灰，重新开启后恢复。
- [ ] **两段式静默预备与空闲安全重启守卫**：验证发现新版本后自动进入后台下载、SHA-256 校验与 `ready` 就绪态；在有弹窗打开、键鼠活跃操作（`< 45s`）或处于 `pre_alert` / `resting` / `sealed` 护屏态时绝不自动重启；回到普通桌面且静置满 45 秒（或手动点击「立即重启更新 / 升级 vX.Y.Z」）时先完整保存连坐进度与统计再替换重启。
- [ ] **自动化测试与构建门禁**：`node --test tests/*.mjs` 全量通过，`./scripts/build.sh` 编译通过并平滑重启生效。

---

## 4. 交接与验收简记

### 施工交接（2026-12-12）
- 已在共享状态机与偏好设置底部补齐零高度增量的「自动检查更新」+「自动安装更新」双开关（默认开启，关闭自动检查时自动安装联动置灰），并在 macOS 与 Windows 双端 `UpdateManager` 同步实现后台静默下载、`SHA-256` 校验预解压就绪（`ready`）及普通桌面无弹窗且键鼠静置满 45 秒时先落盘连坐进度与统计再无感替换重启。
- 全量 40 项自动化单测（`node --test tests/*.mjs`）与 `UNIVERSAL=1 ./scripts/build.sh` 双架构通用包构建全绿，平滑退出旧实例并覆盖重启 `v0.1.4` 宿主后生效。

_待独立验收追加_
