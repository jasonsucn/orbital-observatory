# ORBITAL · 星穹观测台

> **SEE EVERYTHING** — The observatory for every signal.
> 把数据智能重新想象成一座真实的天文观测台：一颗黑曜石「引力核」，一圈由百万数据火花组成的熔金吸积盘，以及五幕可以亲手操作、会即时回应你的「观测仪器」。

本页把效果图 [`01-ORBITAL-星穹观测台.png`](../科技数据产品页面效果图/final/01-ORBITAL-星穹观测台.png) 当作设计契约，而不是一张贴图：保留其宇宙巴洛克 × 瑞士编辑排版的设计 DNA，并把静态画面扩展为一整页可滚动、可拖拽、可提问、可运行、可预约的真实交互页面。原则是**不克制、不收敛**：首屏不是唯一的高潮，五幕都有自己的氛围呼吸、微交互与深度玩法。

![Reference vs Implementation](docs/contact-sheet-compare.png)

![Desktop contact sheet](docs/contact-sheet-desktop.png)

![Mobile contact sheet](docs/contact-sheet-mobile.png)

---

## 立即体验

- **在线预览（当前已启动）**：<http://127.0.0.1:5595/>（`python -m http.server 5595 --bind 127.0.0.1`，根目录为本项目）
- **离线双击打开**：[`ORBITAL.html`](ORBITAL.html)（单文件交付，字体 / CSS / JS / 图标全内联，零外部请求；`index.html` 为同一构建产物）
- 源码与重新构建：
  ```powershell
  cd "D:\DeepSeek Harness WorkSpace\ORBITAL-星穹观测台"
  node build.mjs                    # 生成 index.html 与 ORBITAL.html
  python -m http.server 5595 --bind 127.0.0.1
  ```
- 调试：`?debug=1`（左上 HUD：FPS / JS 耗时 / 渲染分辨率 / 光核参数），`?quality=high`（锁定高画质用于截图验收），`?quality=low`（低性能兜底）。

> 建议在桌面端打开声音（右上 SOUND OFF → ON），音频默认关闭且只在用户点击后启动；关闭声音时全部交互仍完整可用。

---

## 01 图设计理念分析（以及如何转成页面）

### 1. 隐喻：数据智能 = 天文观测

| 效果图母题 | 设计含义 | 页面中的转译 |
|---|---|---|
| 黑曜石黑太阳（引力奇点） | 噪声止息之处，信号开始显形 | 实时 GLSL 黑体日食：近黑球体 + 细金环 + 体积日冕 + 两枚沿环运行的高光耀点 + 镜头光晕 |
| 熔金吸积盘 / 轨道丝带 | 海量数据流被引力捕获、加速、发光 | 透视吸附盘（WebGL 气体 + 3,100 枚 GPU 加法火花 + 拖尾 + 遮挡 + 闪烁）；可从右上拖拽改变盘面倾角/自转惯性 |
| 黑曜石 / 茄紫 / 玫瑰 / 品红 / 熔金 / 电青星云 | 数据的光谱：复杂、稀有、令人敬畏 | 4 层域扭曲 FBM 星云着色器，彩虹色只来自一组精选的珠宝色带，避开草绿/浊色；随滚动在五幕间连续演化 |
| 大面积左侧暗场 | 给文字留出呼吸，让巨物与静默对峙 | 左文右景的编辑网格；Hero 51% 处以大负空间托住两行 Didone 巨字 |
| 高反差 Bodoni 正体 `SEE` + 斜体 `EVERYTHING` | 理性与惊叹并存：先看，再震撼 | 自托管 Bodoni Moda，SEE 正体 / EVERYTHING 等大斜体；每个字母独立入场、指针磁吸抬升与提亮 |
| 等宽微标 / 细金线 / 竖排阶段标签 | 精密仪器与科学观测的秩序感 | IBM Plex Mono 微标、1px 渐变金线、固定竖排 `01 — OBSERVE` 等五阶段标识、顶部天文仪表坐标 |

### 2. 构图与阅读路径

`SEE → EVERYTHING → 日冕高光 → 倾斜盘面 → 底部指标` 的 Z 形路径被保留并在滚动中扩写为五幕：

1. **OBSERVE / 观测**（170svh 粘性）：文字压住日食左缘，数据盘从字后与字前穿过；底部 `EXPLORE THE PLATFORM` 与三枚实时指标建立锚点。
2. **INTELLIGENCE / 信号图谱**：左文右星图；宇宙继续流动，但让位给 142 节点三维「信号图谱」。
3. **INSTRUMENT / 决策仪器**：左目录右仪表；环形刻度盘 + 玻璃仪器面板，三个镜头（SENSE / REASON / ACT）组成一台可操作的决策天文仪。
4. **SCALE / 规模即确定性**：回到居中大留白构图：巨型 Didone 数字横排三列，背景轨道椭圆与右上日食维持同一片天空。
5. **ACCESS / 进入观测站**：与首屏形成 bookend：黑太阳重新成为主角，表单提交成功触发日冕耀斑、全谱星火与三重脉冲环的「接收信号」终章；下方是完整页脚。

### 3. 色彩与字体系统

- **底色**：`#06030F` 深渊茄黑；星云/盘面只在其上叠加光，不铺实体色块。
- **强调**：熔金 `#FFC46B` 为主，香槟 `#FFE3AD` 为辅；玫瑰 `#FF5D9E` / 品红 `#E46CFF` / 紫 `#9A6DFF` / 电青 `#6FE4FF` 只作为星云、粒子与状态色出现（SENSE 金 / REASON 玫瑰 / ACT 青）。
- **字体**：
  - Display：`Bodoni Moda`（OFL，自托管 woff2，含斜体）— 英文标题、巨型数字；
  - 中文：`Noto Serif SC` / `Songti SC` / `STZhongsong` 系统宋体回退 — 编辑感中文副题与正文；
  - UI：`Instrument Sans`（OFL，自托管）；微标：`IBM Plex Mono`（OFL，自托管）。
- **版式 token**：左右安全边距 `clamp(22px, 4.8vw, 76px)`；Hero 标题 9.5vw；Atlas/Deck 标题 5.4/5.25vw；Scale 数值 8.5vw；最小微标 8–10px（高字距全大写），移动端正文 ≥ 12px。

### 4. 不克制、不收敛：四层生命力

| 层 | 内容 | 出现在 |
|---|---|---|
| **L1 持续呼吸** | WebGL 星云漂移、吸积盘气体差速旋转、3100 粒子公转/拖尾/闪烁、日冕流光与双耀点、噪点颗粒、轨道刻度自转、天球自动旋转、Sense 四臂螺旋流、Scale 轨道椭圆与探针轨道线 | 全部五幕（离屏停止 3D/2D 重绘；减动模式下全部静止但保留完整画面） |
| **L2 微交互** | 指针引力透镜光斑、Bodoni 字母磁吸、可换检测孔径的自定义光标（环/弧/刻度/标签）、按钮/领域标签/指标/卡片悬停与焦点反馈、滚动进度细线、音效开关 | 全页 |
| **L3 深度互动（主峰）** | ① Hero 拖拽轨道（真实改变吸积盘 roll/tilt，带惯性）与点击/轻触发送引力脉冲（GLSL 波纹 + 1024 级星火 + 脉冲环）；② Atlas 142 节点星图：拖动旋转、悬停追踪、点击深潜、4 领域筛选、NEXT SIGNAL 巡游、动态详情档案 + 趋势图；③ Deck 三镜头：Sense 注入 Surge、Reason 自然语言/示例提问与扫描态、Act 三套 Playbook 五节点实时运行与结果揭示；④ Scale 望远镜探针切换与数字计数；⑤ Access 真实校验→校准→成功回执→重置，触发全屏日冕耀斑庆祝态 | 五幕各一处 |

主峰交互是 **SEE EVERYTHING 的日食日冕**：指针移入让文字逐字抬升；按住背景拖动直接转动吸积盘并保留惯性；单击/轻触释放引力脉冲，让星云、盘面、粒子与声音一起荡漾。它让「观测」从看变成触碰。

---

## 五幕操作清单

### 01 Hero — OBSERVE
- **拖动背景**（鼠标）：旋转吸积盘 / 改变倾角，松开带惯性衰减；光标显示 `ORBITING`。
- **点击 / 轻触背景**：发送引力脉冲（shader 同心波纹 + 3D 星火 + Canvas2D 环 + 合成音）。
- **悬停标题**：Bodoni 字母磁吸抬升/提亮。
- **EXPLORE THE PLATFORM / 导航**：平滑滚动到对应幕；顶部进度细线与竖排阶段标签同步；顶栏滚后毛玻璃化。
- **SOUND**：首次点击启用 Web Audio：D-Lydian 氛围 Pad、滤波风噪、随机钟琴、脉冲/操作音效；浏览器不支持时显示 `SOUND —` 并禁用。

### 02 Intelligence — SIGNAL ATLAS
- **拖动星图**：带惯性旋转 142 节点三维星云；悬停显示 `ID · REGION · metric · title` 提示。
- **点击星点**：选中并更新右侧/下方信号档案（标题、数值、变化、中文注解、六来源、贝塞尔趋势图重播）；产生局部星火与脉冲环。
- **领域标签**：ALL 142 / REVENUE 42 / PRODUCT 38 / RISK 28 / INFRA 34；非当前领域节点淡出，连线重组，计数同步，选中自动切换至该域信号。
- **NEXT SIGNAL →**：在当前领域内巡游下一颗信号。
- 星图坐标 `FRAME / RA / DEC`、节点计数持续更新；选中节点有旋转刻度环、十字准星与流动光点连线。

### 03 Instrument — ORBITAL DECK
- **镜头目录**：SENSE / REASON / ACT（点击或 `↑ ↓ ← → Home End` 切换；自动同步 `aria-selected/tabindex/hidden`、`--deck-accent` 强调色、仪表外环光弧 120° 转动、镜片编号）。
- **SENSE**：Canvas2D 四臂螺旋数据流；`2.4T EVENTS INGESTED / DAY` 实时轻微呼吸计数；点击 `INJECT A SIGNAL SURGE` → 2.9T、漩涡加速、额外星火/脉冲/上升扫频音，按钮进入完成态并自动恢复。
- **REASON**：输入问题或点击示例芯片（收入 / 区域风险 / 产品使用 / 预留基础设施问题）；显示 `TRACING…` 扫描遮罩，约 0.8s 后本地信号库返回答案，同时重播图表、置信度、指标与来源（**本页为概念演示，答案为本地规则/预置信号库模拟，不是真实 AI 或企业数据**）。
- **ACT**：选择 `REVENUE DEFENSE` / `ANOMALY SHIELD` / `CHURN GUARD`，点击 `RUN PLAYBOOK`；五个节点依次点亮、SVG 虚线变实、光点沿贝塞尔路径流动、状态文案推进、步骤音阶、完成后结果数字点亮并庆祝；可 `RUN AGAIN`。
- `instrument__panel` 是单块深色玻璃仪表，**不是通用卡片墙**。

### 04 Scale — THE SCALE OF CERTAINTY
- 三项巨型指标：`1.2B EVENTS / SECOND`、`99.999% UPTIME`、`142 EDGE REGIONS`；进入视口时由 0 计数到终值。
- **悬停 / 点击 / 键盘聚焦** 任一指标：切换 `TELESCOPE PROBE` 读数、坐标、轨道环高亮、局部星火与音效。
- 品牌名与客户数均为虚构演示；`FICTIONAL CUSTOMERS · CONCEPT DEMO` 已标注。

### 05 Access — FINAL OBSERVATION
- 工作邮箱校验：空值 / 格式错误分别给出中文错误、`aria-invalid`、字段抖动；输入即清除错误。
- 有效提交：按钮 `CALIBRATING…` → 760ms 后切换成功回执卡（显示邮箱），触发全屏日冕耀斑、全谱星火、三重脉冲环、Web Audio 和弦；成功卡接管焦点。
- `SEND ANOTHER SIGNAL ↻`：清空并回到表单；数据只留在此浏览器内存，不发送、不存储。
- 页脚：OBSERVATORY / ENTERPRISE 真实页内锚点（Observe / Signal Atlas / Orbital Deck / Scale / Request Access / Book a Demo → Access），SKY STATUS 展示概念演示状态。

### 导航与辅助
- **桌面**：居中导航链接 + REQUEST ACCESS（跳 Access）+ SOUND + 顶部阅读进度线；键盘可达，focus-visible 2px 电青轮廓。
- **移动端**：菜单按钮 → 全屏 `OBSERVATORY INDEX` 目录（01–05 + 中文，Open 时 `aria-expanded=true`、背景滚动锁定、焦点入目录；`Esc` 关闭并还焦点；点击链接平滑滚动并关闭）。
- **跳转链接**：Tab 首项「跳过到：信号图谱」。
- **PRM**：`prefers-reduced-motion` 下时间冻结、指针磁吸/自定义光标/漂浮星火关闭、所有入场即时显示，Atlas 拖动仍可手动操作；Reason/Act/Scale/Access 立即完成，不要求动画。

---

## 技术栈（零依赖、单文件）

| 层 | 实现 |
|---|---|
| **背景星云 / 日食 / 吸积气体** | WebGL1 全屏片元着色器：4 层 FBM 域扭曲、7 停珠宝光谱、4 层星点 + 3 层十字星芒、真实透视圆盘（局部坐标 `R(-roll)` → 倾角投影 → 差速极坐标噪声）、前后遮挡、黑体球体、细金环、体积日冕、边缘耀斑十字、指针引力透镜、点击脉冲环、全屏脉冲闪、Filmic 色调映射、暗角与胶片颗粒 |
| **吸积盘粒子** | 3,100 枚（移动 1,500）环绕数据火花：3 段径向分布、5 条概率性旋臂、开普勒式角速度、每粒子尺寸/颜色/闪烁相位/拖尾；解析前后遮挡（背面穿入黑日半径内即隐藏）；顶点着色器单批绘制（发光 quad + 速度拖尾 quad），WebGL `SRC_ALPHA, ONE` 加法混合；指针与脉冲邻近提亮 |
| **交互星火** | 最多 520 枚自由粒子（脉冲、节点选择、Deck 操作、表单成功）：拖尾 + 辉光，速度阻尼、微重力/湍流；同一粒子 pass 合批 |
| **FX 叠层** | Canvas2D 自适应 DPR：多环扩散、径向辐条、延迟、混合着色；与 GLSL 波纹分层 |
| **Signal Atlas** | Canvas2D 142 节点：Fibonacci 球面 + 径向扰动、确定性种子；同域 2 近邻星座连线、深度排序、预渲染径向精灵、逐领域批次描边、聚焦流动光点、拖拽惯性、自动旋转、悬停拾取与提示、领域筛选、动态档案与 Catmull-Rom→贝塞尔图表 |
| **Orbital Deck** | DOM/SVG：SVG 刻度盘（72 刻度 + 旋转弧段）、72 个动态刻度、CSS `transform-origin` 动画；Canvas2D Sense 螺旋（4 臂 × 42 粒子 + 核心径向渐变）；Reason 定时模拟扫描与 SVG 图表重播；Act 五节点 DOM + SVG 贝塞尔路径 `getPointAtLength` 光点运行；rAF 状态机 |
| **Scale / Access** | rAF 数字缓动、轨道椭圆 CSS 视差、受控表单状态机、成功庆祝编排（GL 脉冲 + 多主题星火 + 3 个 FX 环 + Audio 和弦） |
| **音频** | 纯 Web Audio：DynamicsCompressor → 主增益；程序生成卷积混响脉冲；7 声部 D-Lydian 氛围 Pad（三角/锯齿/正弦 + 缓 LFO 滤波 + 声像）；棕噪带通风；随机五声/六声钟琴；脉冲、Surge、Playbook 音阶与成功和弦。默认 off，懒初始化。 |
| **动效编排** | 五幕粘性滚动（首屏 170svh，Atlas/Deck 200svh，Scale 160svh；≤900px 自动切为文档流，避免小屏裁切）；连续参数插值 `smoothstep` 驱动 WebGL 日食位置/大小/盘面/星云；IntersectionObserver 入场；标题逐字 `.ch` 遮罩；页面仅对 transform/opacity/filter 做过渡；Canvas 模块仅在可见时绘制 |
| **性能** | 自适应分辨率（DPR≤2、像素预算 1.65M desktop / 1.3M mobile、高画质 2.3M）；持续 5s 后，若 2 个连续采样 <38fps 则分辨率 ×0.82（下限 .45），6s 稳定后小幅恢复；`?quality=high|low|auto` 可覆盖；设备像素比与窗口大小变化经 debounce 重测 |
| **降级** | 无 WebGL → `.no-webgl` CSS 星云/黑日/轨道环 fallback；无 JS → 保留全部文案、流程布局与静态样式（`html:not(.js)` + `<noscript>`）；无音频 → 按钮禁用显示 `SOUND —`；触屏/减动 → 不启用自定义光标、不做标题磁吸、显示原生指针；离线 `file://` 全功能 |
| **质量** | 110 条自动断言、无 console/pageerror；DOM 可访问名称、表单错误 alert、live regions、键盘 Tab 序列、Esc 焦点归还全部实测 |

---

## 文件结构

```
ORBITAL-星穹观测台/
├─ ORBITAL.html                 ← 交付：单文件成品（离线可开）
├─ index.html                   ← 同一构建产物（本地服务入口）
├─ build.mjs                    ← 构建：内联 4 套 woff2 + style.css + app.js → 两文件；vm.Script 语法校验
├─ src/
│  ├─ template.html             ← 语义化 DOM / SVG 仪表环 / 五幕结构
│  ├─ style.css                 ← tokens → 组件 → 五幕 → 响应式 → reduced-motion
│  └─ app.js                    ← WebGL shader、粒子、Atlas、Deck、Scale、Access、Audio、输入、rAF 主循环
├─ assets/fonts/                ← Bodoni Moda（正/斜）、Instrument Sans、IBM Plex Mono woff2
├─ docs/
│  ├─ contact-sheet-desktop.png
│  ├─ contact-sheet-mobile.png
│  ├─ contact-sheet-compare.png
│  ├─ qa-report.md              ← 完整验收与性能报告
│  ├─ perf-report.json          ← 原始性能采样
│  └─ shots/                    ← final-* 成品截图 + edge-* 边界证据 + 过程记录
└─ tools/
   ├─ quick.mjs                 ← 单幕截图 / 状态探针
   ├─ interaction-test.mjs      ← 桌面 1440×900 功能与无障碍交互
   ├─ mobile-test.mjs           ← 390×844 / 375×667 / 360×640 功能、触控、溢出
   ├─ mobile-probe.mjs          ← 4 个移动/平板视口的几何、触控目标、截图探针
   ├─ edge-test.mjs             ← reduced-motion / no-JS / no-WebGL / file:// / 键盘
   ├─ perf-test.mjs             ← 桌面 & 移动、高画质 & 自动画质、脉冲压力
   ├─ final-shots.mjs           ← 成品截图集
   ├─ make-contact-sheet.py     ← Pillow 联系表排版
   └─ acceptance.mjs            ← 一键串行全部套件
```

---

## 验收摘要

- **最终结果**：`ACCEPTANCE RESULT: ALL SUITES GREEN`；110 条 `ok` 断言通过，`FAILED: 0`，所有页面会话 `errors: none`。
- **桌面 1440×900**：WebGL 初始化 / 脉冲 / 拖拽惯性 / 平滑导航 / Atlas 悬停-点击-筛选-NEXT / Deck 三镜头-Surge-扫描态-提问-键盘方向键-Playbook 完整状态机 / Scale 计数与探针 / Access 空值-格式-校准-成功-重置 / SOUND 开关。
- **移动端**：390×844、375×667、360×640 三视口全部功能通过；无横向溢出；390/375/360 标题均在视口内；触控脉冲、菜单焦点/Esc/跳转、Reason、Act、Surge、Atlas 筛选/NEXT、Scale、Access 全通过；`768×1024` 平板几何探针通过。
- **边界**：减动（时钟冻结、静态 GL 帧、即时完成全部流程）、no-JS（完整文案/回退可见）、no-WebGL（CSS 星云 fallback + Canvas2D 模块正常）、`file://` 离线（自托管字体 loaded、0 外部请求、0 报错）、键盘（skip-link → brand → nav×4 → SOUND → REQUEST ACCESS → EXPLORE 顺序与 focus-visible）。
- **性能（Chromium headless + D3D11 / RTX 4060 Laptop）**：桌面 1440×900 高画质及自动画质、移动 390×844 DSF2 高画质及自动画质，五幕典型 **59.9–60.3 fps**（p95 帧间隔 16.7–16.8ms，JS 主线程 1.2–2.6ms/帧）；桌面高画质 Access 窗口一次采样均值 55.1fps（p95 仍 16.7ms，单次采样，其余窗口 60fps）；连续三次脉冲压力下 **60.3fps**，峰值 174 枚自由星火 + 6 个 FX 环。详见 [`docs/qa-report.md`](docs/qa-report.md) 与 [`docs/perf-report.json`](docs/perf-report.json)。
- **截图**：桌面 10 张（含 Atlas 两张状态）、移动 10 张成套成品图见 `docs/shots/final-*.png`；上述三张联系表各以 9 格总览精华。

重新跑完整验收：
```powershell
# 先确保 5595 端口的 HTTP 服务在项目目录运行，并让 TEMP 指向可写目录（Windows 沙箱可能需要）
node tools/acceptance.mjs
```
更多证据、逐项结果、修复记录与限制见 [`docs/qa-report.md`](docs/qa-report.md)。

---

## 设计 / 素材 / 许可声明

- **设计参考**：效果图 01《ORBITAL · 星穹观测台》及《提示词与生成说明》，仅作为设计研究与概念转译依据；成品页面未嵌入效果图或其任何裁片，所有天文场景、星图、仪表与图标均为实时生成/SVG/Canvas 代码。
- **字体**：Bodoni Moda、Instrument Sans、IBM Plex Mono 为 SIL Open Font License 字体，woff2 自托管于 `assets/fonts/`（由 Fontsource 分发文件取得，沿用工作区既有字体资产）。中文使用系统 `Noto Serif SC` / 宋体回退；若在没有中文字体的非中文系统上打开，会回退到系统默认衬线 CJK，可能出现字形差异。
- **数据与文案**：所有指标（1.2B events/sec、99.999% uptime、142 edge regions 等）、客户名（AURELIA、Northwind、VANTA、Helios、LUMEN、KITE/）、信号图谱 142 节点及其内容、Reason 回答、Playbook 与结果均**纯属虚构**，用于概念演示；页脚与界面已明确标注 `CONCEPT DEMO` / `FICTIONAL CUSTOMERS` / `SIMULATED DEMO`。
- **表单**：仅本地校验与状态演示，不提交到后端，不写入 localStorage/cookie；邮箱只显示在当前页面内存。
- **Reason 回答**：由本地静态信号库与关键词匹配返回，不调用任何外部 AI 服务；输入未命中时返回通用演示答案。
- **已知限制**：
  - 非真实 SaaS 产品，不存在后端、支付、账户或持久化；
  - 自定义 3D 星图无鼠标全键盘旋转（键盘用户可用领域筛选按钮 + NEXT SIGNAL 巡游全部信号）；移动端无拖拽 Hero 轨道（保留触控脉冲与滚动；Atlas/Deck 保留触控操作）；
  - Web Audio 依赖浏览器自动播放策略，必须用户手势启用；不支持 AudioContext 时自动降级为静音可用；
  - WebGL 不可用时为 CSS 静态星云 fallback，不包含 GPU 粒子动画；
  - 自托管字体只含拉丁字符子集，中文依赖系统字体回退；在离线单文件里中文可能随系统字体略有差异（本机 Windows 上使用 STZhongsong / Noto Serif SC）。
  - 性能数据来自本机 RTX 4060 Laptop + Chromium D3D11；低端集显设备可能触发自动分辨率回退（这是设计内行为）。
