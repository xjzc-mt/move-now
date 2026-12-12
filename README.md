<div align="center">

# MoveNow · 动一下

**懂分寸的桌面防久坐伙伴 —— 不打断半截思路与会议，离座顺手遮好屏幕，安静记录真实的桌前节律**

[![Release](https://img.shields.io/badge/Release-v0.1.4-DF8666)](https://github.com/xjzc-mt/move-now/releases/tag/v0.1.4)
[![macOS](https://img.shields.io/badge/macOS-13.0%2B_Universal-111827?logo=apple&logoColor=white)](https://github.com/xjzc-mt/move-now/releases/latest)
[![Windows](https://img.shields.io/badge/Windows-10_%2F_11_x64-0078D4?logo=windows&logoColor=white)](https://github.com/xjzc-mt/move-now/releases/latest)
[![Auto Update](https://img.shields.io/badge/Auto_Update-SHA--256_Verified-6D9C8A)](#内置自动更新与原生轻量双端)
[![Privacy](https://img.shields.io/badge/Privacy-Local--Only_%26_Zero_Screen_Recording-5C869C)](#纯本地健康节律洞察与周末小信笺)
[![License: Noncommercial & Assets Reserved](https://img.shields.io/badge/License-Noncommercial_%26_Assets_Reserved-6D8EA2.svg)](LICENSE)

<br />

**[下载 macOS 通用版 (.dmg)](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-macOS-universal.dmg)** ·
**[下载 Windows 安装版 (.exe)](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-Windows-x64-setup.exe)** ·
**[下载 Windows 便携版 (.zip)](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-Windows-x64-portable.zip)**

</div>

<p align="center">
  <img src="docs/images/hero-overview.png" alt="MoveNow 菜单栏状态面板与 15 秒收尾预告" width="100%" />
</p>

---

## 为什么又做了一款休息提醒？

用过几款防久坐软件后，大抵会在三天内把它们关掉，原因通常只有两个：

1. **只靠弹窗，习惯性按掉**：正盯着编辑器改几行代码，屏幕突然跳出提醒，顺手按一下关闭就继续坐两小时。
2. **不看场合，强行黑屏**：拼音选词刚打一半、远程会议正开麦发言、或者接了投影仪做汇报，界面突然接管焦点盖住桌面。

**MoveNow** 尝试把分寸感做到流程里：平时收在菜单栏或系统托盘安静待命，不在图标上跳读秒制造催促；正在打字或开会时懂得避让；人真离开工位时顺手替你把屏幕遮好，而不会像系统锁屏那样掐断桌面上仍在跑的终端任务或 AI Agent。

---

## 五个花心思打磨的细节

### 1. 介入有分寸：等句子敲完，避开每一场会议与演示

| 常见场景 | MoveNow 的处理方式 |
| :--- | :--- |
| **正连续敲键盘 / 选词打半截** | **敲字顺延**：检测到最近 2 秒内有键盘输入时静默等待停顿（兜底上限 20 秒），不抢焦点、不打断输入法选词 |
| **全屏演示 / 投屏 / 正在开麦开摄像头** | **会议与演示静默避让**：识别屏幕镜像、全屏演示以及麦克风或摄像头激活的在线会议；长会议期间照常累计连坐时长不清零，等会议结束再温和提醒 |
| **刚进入关键思路不想被打断** | **15 秒预告 + 「先忙完这阵」无压收尾**：切入全屏前先在顶部出现可一键点击「先忙完这阵」的轻胶囊，给予 20 分钟零催促冗余并在离座停手满 4 分钟后慢淡入封存；连续推迟满 2 次自动静默免打扰 1 小时 |
| **停下鼠标却顺手低头刷手机** | **占住双手的动作引导 + 松手计时**：优先引导双手托后脑后仰、背手展胸或起身接半杯水；默认只有松开键鼠才走倒计时，防止边敲代码边消耗休息时间 |
| **刚才锁屏走开过一趟** | **静看思考计入久坐 & 离座清零**：3～15 分钟未操作识别为静看思考（照常计入本轮久坐），超过 15 分钟或系统锁屏休眠则自动清零重算 |

---

### 2. 离座自动封存 × 多屏空间呼应 × 两阶段电源保活

起身去茶水间或洗手间时，往往会陷入一个小尴尬：**不锁屏怕路过同事瞄见聊天和代码；直接锁屏又会中断正在运行的长任务或网络会话。**

MoveNow 在休息倒计时归零、且检测到你依然未碰键鼠（即人已离开座位）时，会自然滑入与当前主题一致的**离座封存舞台**：

<p align="center">
  <img src="docs/images/sealed-privacy-veil.png" alt="MoveNow 离座自动封存：电纸书暖灰调光与四大主题舞台" width="100%" />
</p>

- **护眼大屏调光，不暴露离开时长**：浅色主题专门压至 **84% 无背光电纸书暖灰明度**，在 27 寸显示器上不刺眼；状态胶囊仅展示日期与`桌面小憩中`，不显示离开了几分钟，每 10 分钟柔和轮换一句平实得体的托管说明。
- **220+ 套独享全屏叙事与迎假庆典（超 4 小时不重复）**：**几何生灵**与**简笔日常**各自拥有 108 套互不重叠的全屏剧目（含跨物种小动物/异构几何伙伴、互动小剧情与跨幕遗留道具碰撞），周五与法定节假日前夕随机呈现多伙伴迎假庆典。
- **多显示器空间呼应**：自动读取屏幕几何排列（左右并排与上下叠放）。主屏作为主角生活舞台，副屏保持干净的远景与时钟；遇到跨屏漫游剧目时，角色会跨过屏幕边框去副屏转一圈再原路返回。
- **一碰即融 + 可选两阶段电源保活**：回到座位轻触键鼠，界面在约 0.8 秒内淡出并把光标焦点原封不动还给离开前的窗口。「封存期防锁屏与后台保活」默认关闭不越界；手动开启后，暂离阶段保持屏幕不锁屏（接电 2 小时 / 电池 25 分钟），超时后礼貌熄屏并转入后台防休眠续保，让终端编译与 AI Agent 照常推进，低电量或低功耗模式下自动释放。

---

### 3. 三套实时透底主题，零“屏幕录制”权限

基于系统原生窗口背景实时模糊合成（macOS 采用 `NSVisualEffectView`，Windows 采用 DWM Acrylic/Mica），**无需“屏幕录制”权限**。透出桌面隐约的色彩和后台轮廓，既能感知程序仍在跑，又不会泄露文字细节：

<p align="center">
  <img src="docs/images/themes-showcase.png" alt="MoveNow 三大内置原生主题：几何生灵、简笔日常、自然视窗" width="100%" />
</p>

- **🟠 几何生灵（默认）**：温润低饱和北欧磨砂圆石，配合弹性呼吸示范沉肩、托后脑舒展等微动作；约 10% 概率偶发旁边多一杯冒热气的茶或飘来一缕微光。
- **✏️ 简笔日常**：干净手绘一笔画线条小狗，望窗远眺、拱背伸懒腰，离座时在电纸书宣纸地平线上追折纸飞机、留淡淡爪印。
- **🪟 自然视窗**：无角色纯粹光学视窗，内置 **🌿 窗棂树影**（斜阳百叶光束与摇曳枝叶）、**🌧️ 晨雾玻璃**（凝露水珠与波纹）、**❄️ 寒霜晶花**（生长分形冰晶），支持固定风格或每次自动轮换。

---

### 4. 纯本地「健康节律洞察」与周末小信笺

点击一级面板右上角的**「洞察」**，可以看到一份完全保存在本地的桌前身体节律记录。它不打分、不制造焦虑，也不采集任何按键字符、剪贴板或网页截图：

<p align="center">
  <img src="docs/images/insights-dashboard.png" alt="MoveNow 纯本地健康节律洞察看板与周末小信笺" width="100%" />
</p>

- **四层桌前真实分布**：把一天客观拆成 **键鼠操作**、**静看思考**（3～15m 无操作但未离座）、**通话会议** 与 **起身回血**，一眼分清“是在狂敲键盘”还是“在盯屏想问题 / 开会”。
- **结构化身体负荷片段**：点击任意指标卡可原地展开明细——包括单段连续久坐（与当时驻留的应用）、手腕连续高频输入与长按拖拽、真松手与离座回血比例、以及单点专注 vs 多任务切换波段。
- **方向感知的多屏建议**：统计光标在主副屏之间的停留占比，如果左侧或右侧副屏停留过高，会在「温和建议」里提醒往反方向缓慢转颈舒展。
- **周末小精灵抛信彩蛋**：周五傍晚（16:30 后）或周末工作时段，每周最多轻叩一次——对应主题的小同伴从屏幕右下角探头抛出一封总结本周最投入时段的节律小信笺，悬停即停，随时收起或点开查看。
- **默认关闭的实验感知（macOS）**：洞察页最底部折叠了「AirPods 颈椎低头姿态」与「退格纠错率波动」开关，默认完全关闭，零额外系统权限弹窗，仅按需自愿开启。

---

### 5. 内置自动更新与原生轻量双端

- **轻巧常驻**：macOS 端采用原生 Swift + AppKit + `WKWebView` 构建（通用二进制约 1 MB），Windows 端采用 `.NET Framework 4.8`（Windows 10/11 系统内置免额外安装运行时）+ WebView2 构建（压缩包约 2 MB），共享同一套 `src/ui/` 状态机与动效引擎。
- **静默检查与无感自动安装**：默认开启后台自动检查与自动安装（每 12 小时检查一次，也可在偏好设置中随时关闭或手动检查）。发现新版后后台自动完成 **SHA-256 摘要校验**与预解压，等回到普通桌面无弹窗且键鼠静置满 45 秒时先保存连坐进度再无感替换重启（也可随时点击状态面板升级胶囊立即重启更新）。

---

## 📦 下载与安装

### macOS（13.0 Ventura 及以上 · Apple Silicon & Intel 通用）

| 方式 | 适用人群 | 说明 |
| :--- | :--- | :--- |
| **方式一：直接下载 `.dmg` 安装包（推荐）** | 所有 macOS 用户 | 下载 [MoveNow-v0.1.4-macOS-universal.dmg](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-macOS-universal.dmg)，双击后将 `MoveNow.app` 拖入「应用程序」。 |
| **方式二：本地 3 秒原生编译安装** | 电脑已有 Command Line Tools / 喜欢自编译 | 见下方两行命令，零第三方依赖直接本机编译签名，**无任何系统拦截提示**。 |

> **macOS 首次打开说明**：作为个人免费独立项目，`.dmg` 安装包未经过 Apple Developer 付费公证。首次从浏览器下载打开若提示“无法验证开发者/已损坏”，在终端运行一行命令解除隔离属性即可正常打开并支持后续应用内自动更新：
> ```bash
> xattr -cr /Applications/MoveNow.app && open /Applications/MoveNow.app
> ```

<details>
<summary>终端两行命令 / AI Agent 本地原生编译安装（macOS）</summary>

```bash
git clone https://github.com/xjzc-mt/move-now.git && cd move-now
./scripts/install.sh
```

或者直接告诉你的 **Claude Code / Cursor / Codex / Antigravity**：
```text
请帮我克隆 https://github.com/xjzc-mt/move-now.git ，运行仓库里的 ./scripts/install.sh 编译安装 MoveNow.app 到应用程序目录并启动它。
```
</details>

---

### Windows（Windows 10 / 11 · x64）

| 版本 | 适用人群 | 说明 |
| :--- | :--- | :--- |
| **安装版（推荐）** | 日常长期使用 | 下载 [MoveNow-v0.1.4-Windows-x64-setup.exe](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-Windows-x64-setup.exe)，默认安装到当前用户目录（无需管理员权限），支持开始菜单快捷方式与后续应用内静默自动更新。 |
| **绿色便携版** | 免安装即拷即用 | 下载 [MoveNow-v0.1.4-Windows-x64-portable.zip](https://github.com/xjzc-mt/move-now/releases/download/v0.1.4/MoveNow-v0.1.4-Windows-x64-portable.zip)，解压到任意可写文件夹后双击 `MoveNow.exe` 运行（同样支持应用内自更新）。 |

> 依赖说明：Windows 11 默认已自带 WebView2 与 .NET Framework 4.8；若极少数精简版 Windows 10 首次启动未检测到 WebView2 Runtime，可从 [Microsoft Edge WebView2 官方页面](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) 获取 Evergreen 引导程序。

---

## 🛠️ 快捷键、工程结构与本地开发

- **快速手动休息**：macOS 为 `⌥⌘R`（Option + Command + R），Windows 为 `Ctrl + Alt + R`；右键或点击菜单栏/托盘图标也可随时触发或开启免打扰。
- **跳过本次休息**：默认「双击 `ESC` 跳过」（前 1.8 秒设防残余敲击误触），可在偏好设置中调整为「单按 ESC」或「严格锁定」。

```text
move-now/
├── src/
│   ├── ui/                  # 跨平台核心：状态机、健康建议规则、三大主题与 220+ 套漫游舞台
│   ├── macOS/               # macOS 原生 Swift / AppKit / WKWebView / UpdateManager
│   └── windows/             # Windows 原生 .NET 4.8 / WebView2 / DWM Acrylic / UpdateManager
├── scripts/
│   ├── build.sh             # 编译 macOS 原生通用包（UNIVERSAL=1）
│   ├── install.sh           # 本机编译安装到 /Applications
│   ├── package_dmg.sh       # 打包 macOS .dmg 与 .zip
│   └── windows/             # Windows 图标生成与 Inno Setup 安装脚本
└── tests/                   # Node.js 状态机与健康建议引擎单元测试
```

```bash
# 运行核心状态机与健康建议单元测试
node --test tests/*.mjs

# macOS 构建通用二进制与 DMG
UNIVERSAL=1 ./scripts/build.sh && ./scripts/package_dmg.sh 0.1.4
```

---

## 📄 许可协议与原创保护（License & Originality Notice）

MoveNow 面向个人用户**免费开放下载与日常使用**（包括在个人电脑与日常办公电脑上安装或本机编译自用），仓库采用**「源码非商用 + 原创视觉资产独立保留版权」**的双层协议（详见 [LICENSE](LICENSE)）：

1. **原创视觉、角色与剧目资产（All Rights Reserved · 保留一切权利）**
   - `MoveNow` / `动一下` 品牌名称与图标、「几何生灵 / 简笔日常 / 自然视窗」角色造型与光学动效、**220+ 套跨屏漫游舞台分镜脚本与动态场景模组**（`src/ui/themes/`）、暖纸视觉设计体系（`src/ui/views/*.css`）及原创交互文案库（`src/ui/core/actions.js`）均由作者独立保留完整著作权，**不包含在任何可再分发的开源授权内**。
   - 严禁（无论人工或借助 AI 编程助手 / 大语言模型 / 自动化工具）提取、改写、换皮复刻、二次分发上述受保护资产，或将其用于生成衍生竞品与商业套壳上架。
2. **核心引擎与宿主代码（PolyForm Noncommercial 1.0.0）**
   - 除上述保留资产外的状态机与双端宿主技术代码遵循 [PolyForm Noncommercial License 1.0.0](LICENSE)，仅供个人学习研究与非商业用途，严禁任何形式的商业售卖、付费打包或商业分发。

> **Copyright & Anti-AI-Cloning Notice (English)**  
> Copyright © 2026 `xjzc-mt`. While individual users may freely run the unmodified official **MoveNow** app on personal or workplace desktops, MoveNow's **brand identity, warm-paper UI design system, original character art, 220+ roaming stage narrative scripts and dynamic scene modules (`src/ui/themes/`), stylesheets (`src/ui/views/*.css`), and curated copy (`src/ui/core/actions.js`) are All Rights Reserved**. Using AI coding agents, LLMs, or automated workflows to clone, translate, re-skin, or redistribute these protected creative assets into derivative applications or third-party repositories is strictly prohibited and subject to DMCA / copyright enforcement. Technical engine code is provided under the [PolyForm Noncommercial License 1.0.0](LICENSE).

如果你也在寻找一款不吵闹、有分寸的桌前休息伙伴，欢迎试用与提 Issue 反馈。
