# ORBITAL · 星穹观测台 — QA / 验收报告

**验收结论：`ACCEPTANCE RESULT: ALL SUITES GREEN`**
功能、移动、边界与性能四套自动化测试全部退出码 0；合计 **110 条 `ok` 断言**、**0 条失败**、所有页面会话 `pageerror` / `console.error` 为 **none**。

- 被测成品：[`ORBITAL.html`](../ORBITAL.html)（等价于 [`index.html`](../index.html)）
- 预览地址：<http://127.0.0.1:5595/>（项目目录 `python -m http.server 5595 --bind 127.0.0.1`）
- 验收日期：2026-12-25
- 性能原始数据：[`docs/perf-report.json`](perf-report.json)
- 成品截图：`docs/shots/final-*.png`；总览：[`contact-sheet-desktop.png`](contact-sheet-desktop.png) / [`contact-sheet-mobile.png`](contact-sheet-mobile.png) / [`contact-sheet-compare.png`](contact-sheet-compare.png)

---

## 1. 测试环境与复现

| 项目 | 值 |
|---|---|
| OS | Windows（工作区 `D:\DeepSeek Harness WorkSpace`） |
| Node | v24，Playwright（工作区 `node_modules`） |
| 浏览器 | Chromium headless，启动参数 `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --enable-gpu-rasterization` |
| GPU | NVIDIA GeForce RTX 4060 Laptop（D3D11） |
| 桌面视口 | 1440×900，DPR 1；另做 1024×768 / 1280×720 视觉抽检 |
| 移动视口 | 390×844、375×667、360×640，DSF 2、`isMobile + hasTouch`；另做 768×1024 平板几何探针 |
| 构建 | `node build.mjs` → 450,192 bytes 单文件（index.html / ORBITAL.html 完全一致），内联 4 个 woff2 + CSS + JS；`vm.Script` 语法校验通过 |

一键运行：

```powershell
cd "D:\DeepSeek Harness WorkSpace\ORBITAL-星穹观测台"
node build.mjs
# 终端 A：python -m http.server 5595 --bind 127.0.0.1
# 终端 B（Windows 无沙箱写权限时先将 TEMP/TMP 指向可写目录）：
node tools/acceptance.mjs
```

套件串行顺序：`interaction-test.mjs`（37s）→ `mobile-test.mjs`（71s）→ `edge-test.mjs`（19s）→ `perf-test.mjs`（99s）。本次运行日志保存在过程目录（未随交付发布）。

---

## 2. 桌面功能验收 — 1440×900（`tools/interaction-test.mjs`）

共 31 条断言全部通过：

| 领域 | 验证内容 | 结果 |
|---|---|---|
| WebGL | 初始化无 shader/link 错误；渲染分辨率 1354×846；初始 FPS 60 | ok |
| Hero 脉冲 | 点击背景后 `pulse.strength > 0`、`freeSparks = 58`、`rings = 2` | ok |
| Hero 拖拽 | 按住移动后 `drag.active=true`、`yaw=0.512`、`pitch=0.057`、光标标签 `ORBITING`；松开后惯性保留（roll 0.783 vs 基线 0.235） | ok |
| 导航平滑滚动 | 点击导航 INTELLIGENCE 后 `scrollY=1530` 等于 Atlas `offsetTop`；`activeAct=1` | ok |
| Atlas 悬停 | 指针移至投影节点 `PRD-010` 后 tooltip 显示 `PRD-010 · CA-TOR +33% · Mobile sessions surge after offline mode.` | ok |
| Atlas 选择 | 点击同一节点后 `selectedId=PRD-010`，档案标题/领域联动（product） | ok |
| Atlas 领域筛选 | PRODUCT → `filter=product`、`dossier[data-domain=product]`、选中自动切换为 `PRD-…`、计数 `PRODUCT · 38 NODES` | ok |
| Atlas NEXT SIGNAL | `PRD-010 → PRD-023`，且留在当前领域 | ok |
| Deck 导航 | 导航 PLATFORM → `activeAct=2`、`scrollY=3330` | ok |
| SENSE Surge | 点击后按钮 disabled、主读数 `2.9T`（保持 0.85s 后回落 2.4T）、脚注切换、1.75s 后按钮恢复 `INJECT A SIGNAL SURGE` | ok |
| Deck 镜头切换 | REASON：`DECK.mode=reason`、panel 可见、`#deckModeArc` 旋转 120deg、`#deckCode=LENS 02 / REASON` | ok |
| Reason 扫描态 | 提交后立即 `.is-scanning` 出现 | ok |
| Reason 回答（键盘 Enter） | 提问 `Which region is at risk?` → 标题含 `EU-West`、指标 `3.2×`、扫描层退场、图表 path 已生成 | ok |
| Reason 芯片 | 点击收入芯片 → 标题含 `DACH`、指标 `+18.6%` | ok |
| Tabs 键盘 | 焦点在 REASON 按 `↓` → ACT 激活、焦点到 `tab-act`、`aria-selected=true` | ok |
| Playbook 选择 | ANOMALY SHIELD 激活后标题、三个结果 `0.8s / −74% / 0`、状态 READY 更新 | ok |
| Playbook 运行中 | 运行 0.6s 后：`is-running`、按钮 disabled、状态 `Latency anomaly · payments-eu`、恰有 1 个 active 节点 | ok |
| Playbook 完成 | 3.6s 后 `is-done`、outcomes `is-achieved`、按钮 `RUN AGAIN`、5 节点 done | ok |
| Scale 计数 | 进入视口并等待后 `SCALE.counted=true`，三值 `1.2 / 99.999 / 142` 精确终值 | ok |
| Scale 探针 | 点击 B / CERTAINTY → `SCALE.active=1`、`.is-probed` 移至 B、`PROBING B / CERTAINTY · 142/142 REGIONS NOMINAL` | ok |
| Access | 滚动到位 `activeAct=4`、`scrollY=6570` | ok |
| Access 校验（空） | 错误文案非空、`aria-invalid=true`、字段 `.is-error` 抖动 | ok |
| Access 校验（格式） | `not-an-email` → 提示含「例如」 | ok |
| Access 校准态 | 有效邮箱提交后按钮 disabled、文案 `CALIBRATING…` | ok |
| Access 成功 | 0.95s 后显示回执、邮箱回显 `ada@lovelace.dev`、表单隐藏；`flare≈0.84`、自由星火 262、脉冲环 5 | ok |
| Access 重置 | 点击 `SEND ANOTHER SIGNAL` 后表单恢复、成功卡隐藏、输入清空 | ok |
| SOUND | 点击后 `aria-pressed=true`、`SOUND ON`、AudioContext `running`；再次点击 `SOUND OFF`、enabled=false | ok |

无 `pageerror`，无 `console.error`。

> 注：`mobile-test` 中另有三视口重复的对应检查；桌面套件中的 `entry` 钩子会恢复鼠标移动与滚动位置，所以截图可复现。

---

## 3. 移动端验收 — 390×844 / 375×667 / 360×640（`tools/mobile-test.mjs`）

每个视口 19 条断言（共 57 条）全部通过：

| 检查 | 结果 |
|---|---|
| 无横向溢出 `documentElement.scrollWidth <= innerWidth`（390 / 375 / 360） | 全部通过 |
| WebGL 移动端启用；触屏不隐藏系统指针（`has-cursor` 为 false） | 通过 |
| Hero `EVERYTHING` 每个 `.ch` 的左右边均落在视口内（内缩 ≥ 4px） | 三视口全部通过 |
| 触控轻点 Hero 背景 → `pulse.strength=1`、free sparks=32 | 通过 |
| 菜单：点击后 `menu-open`、`aria-expanded=true`、`aria-hidden=false`、焦点进入 `#mobileMenu`、`body overflow=hidden` | 通过 |
| 菜单 `Esc` 关闭并把焦点归还 `#menuBtn` | 通过 |
| 点击目录 `INSTRUMENT` → 菜单关闭、`activeAct=2`、Deck 为 SENSE | 通过 |
| Deck REASON tab 显示面板（面板高约 473px） | 通过 |
| 点击收入芯片 → 回答标题含 DACH、`+18.6%`；卡片高 223px | 通过 |
| ACT：选择 CHURN GUARD 并运行 → 完成态 `is-done + is-achieved + RUN AGAIN`，5 节点 done | 通过 |
| SENSE Surge → `2.9T`、按钮禁用 | 通过 |
| Atlas 领域 RISK → `filter=risk`、`dossier[data-domain=risk]`、选中 `RSK-…` | 通过 |
| Atlas NEXT SIGNAL → 切换到另一 `RSK-…` | 通过 |
| Scale 探针（C）→ active=2、counted=true、精确终值 `1.2 / 99.999 / 142` | 通过 |
| Access 错误邮箱 → 中文错误 + `aria-invalid=true` | 通过 |
| Access 有效邮箱 → 成功卡可见、邮箱回显、无横向溢出 | 通过 |
| Access 重置 → 表单恢复、无横向溢出 | 通过 |
| 页脚链接字号 ≥ 12px | 通过 |
| Console/page errors | 三视口均 none |

### 移动/平板几何探针（`tools/mobile-probe.mjs`，4 视口）

最新一次运行（`TEMP` 指向项目 `.tmp`）：

| 视口 | `docW == vw` | 各 section `scrollW == clientW` | 触控目标偏小（`smallTargets`） | 越界元素 |
|---|---|---|---|---|
| 390×844 | 390 == 390 | 5/5 等于 390 | **0** | 5 个 `.cursor__*`（指针专用，父层 opacity 0；不参与布局、无 pointer-events） |
| 375×667 | 375 == 375 | 5/5 等于 375 | **0** | 同上 |
| 360×640 | 360 == 360 | 5/5 等于 360 | **0** | 同上 |
| 768×1024 | 768 == 768 | 5/5 等于 768 | **0** | 同上 |
| 错误 | 四视口均 `ERRORS none` | | | |

说明：`overflowEls` 仅包含固定定位、尺寸为 0 的 `#cursor` 的 5 个子 span（x 坐标在 -46…46 之间）；在触屏上 `#cursor` 不可见，且 `overflow-x: clip` 阻止其产生滚动。修复后的触控目标：SOUND 40×40、domain 高 40、Deck tab ≥44、deck-action 44、playbook 38、ask-chip 38、dossier NEXT ≥40、footer 链接 38、success reset ≥38、brand ≥40。`mobile-probe` 在四视口首屏对可见可交互元素报告 `smallTargets=[]`；隐藏面板内按钮的尺寸由 CSS 规则与 `mobile-test` 实际点击路径覆盖（所有触控路径均通过）。

---

## 4. 边界与降级验收（`tools/edge-test.mjs`）

| 模式 | 断言与实测 | 结果 |
|---|---|---|
| **prefers-reduced-motion** | `matchMedia=true`、`state.reduced=true`；等待 0.65s 后 `state.time` 与 `orbitTime` 完全不变；`#cursor` display:none 且无 `has-cursor`；`.hero__kicker` / title 字 opacity=1；WebGL 仍输出静态帧 | 通过 |
| 减动下功能 | Reason 芯片立即出风险答案且无扫描残留；Playbook 点击即 complete + achieved + `RUN AGAIN`；Scale 立即终值；Access 约 0.16s 内成功回执 | 通过 |
| **no-JS** | `<html>` 无 `js` 类；H1 文本 `SEE EVERYTHING` 且高 241px；kicker opacity 1；rule 无隐藏 transform；`.universe-fallback` 与 `.noscript` 均 `display:block`；五幕高 `[1530, 900, 900, 900, 900]` 全部流式可读 | 通过 |
| **no-WebGL** | 注入 `getContext('webgl')→null` 后 `class=js no-webgl`、`gl=false`、`glError='WebGL context unavailable'`、`#universe` opacity 0；`.universe-fallback` 输出 radial-gradient 星云；标题可见，Atlas canvas 宽 773、Sense canvas 宽 371，Canvas2D 正常 | 通过 |
| **离线 file://** | 打开 `ORBITAL.html` 的 file URL：WebGL 正常、`document.fonts` 中 Bodoni Moda（2 个）、Instrument Sans、IBM Plex Mono 全部 loaded、无任何非 file/data 请求、无报错 | 通过 |
| **键盘** | 首 Tab 聚焦 `.skip-link`（「跳过到：信号图谱」）；随后 Tab 序列：brand → nav PLATFORM / INTELLIGENCE / CUSTOMERS / PRICING → SOUND → REQUEST ACCESS → EXPLORE；导航链接 focus-visible 为 2px 实线青色；skip link Enter 原生跳转 `#intelligence`（y=1530） | 通过 |
| **控制台** | 全部边界会话 `errors: none` | 通过 |

截图证据：[`shots/edge-reduced.png`](shots/edge-reduced.png)、[`shots/edge-nojs.png`](shots/edge-nojs.png)、[`shots/edge-nowebgl.png`](shots/edge-nowebgl.png)、[`shots/edge-offline.png`](shots/edge-offline.png)。

---

## 5. 性能验收（`tools/perf-test.mjs` → `docs/perf-report.json`）

环境：Chromium headless + D3D11 / NVIDIA RTX 4060 Laptop；每幕 2.6s 采样 rAF 帧间隔；自动质量开启自适应逻辑。测量时桌面 Deck 窗口内先点击 Surge，Hero 压力测试连续三次点击后采样 2.2s。

### 桌面 1440×900，DPR 1

| Run | 画质 | Hero | Atlas | Deck | Scale | Access | 脉冲压力（2.2s） |
|---|---|---|---|---|---|---|---|
| desktop-high | `?quality=high`（锁定 1354×846） | **60.2** fps | **60.1** | **59.9** | **60.2** | **55.1**（p95 16.7ms，单次采样） | **60.3** fps · p95 16.8ms · 峰值 174 sparks / 6 rings |
| desktop-auto | 默认自动（首帧 1238×774，scale=1） | 60.2 | 60.3 | 60.3 | 60.1 | 60.1 | 60.2 fps · 峰值 174 / 6 |

高画质 p95 帧间隔 16.7–16.8ms；JS update+render 合计 1.7–2.4ms/帧。`access` 那一次 55.1 位于连续切幕后的单次 2.6s 采样，同次 p95 仍为 16.7ms（仅少量长帧拉低均值）；其余窗口与自动模式均为 ~60fps。未触发降质（`scale=1`）。

### 移动 390×844，DPR 2（DSF2，触控）

| Run | 画质 | Hero | Atlas | Deck | Scale | Access |
|---|---|---|---|---|---|---|
| mobile-high | `?quality=high`（渲染 733×1587） | 60.2 | 59.9 | 60.2 | 60.1 | 60.1 |
| mobile-auto | 默认自动（718×1553） | 60.2 | 60.1 | 60.3 | 60.2 | 60.3 |

全部会话 `errors: none`。移动端每帧 JS 1.2–2.6ms。

### 自适应与回退策略（代码审查 + 运行验证）

- 初始渲染分辨率按设备 DPR（≤2）× 基础比例（桌面 .86 / 移动 .92）× 自适应 scale；像素预算：桌面 1.65M、移动 1.3M、`quality=high` 锁定最高 2.3M；默认 1440×900 DPR1 得到 1238×774，`high` 得到 1354×846。移动 DPR2 下分别得到 718×1553 与 733×1587（受像素预算限制）。
- 运行 5s 后仍低于 38fps 连续 2 个采样，scale ×0.82（下限 .45）；6s 稳定后可缓慢回弹 ×1.07；本机全 Run 均保持 scale=1，没有触发降质。
- `?quality=low` 锁定 base .55（保留自适应上限 .55）；`?quality=high` 锁定 base .94 并禁用降质。
- 不可见区域的 Canvas2D（Atlas/Sense）在 update 中直接 return，不绘制；当前机器上离屏后主要由 WebGL 背景继续全屏绘制。

---

## 6. 视觉还原与验收截图

| 内容 | 文件 |
|---|---|
| 参考 vs 实现并排 | [`contact-sheet-compare.png`](contact-sheet-compare.png) |
| 桌面 9 幕总览（含两张 Atlas、两张 Access 状态） | [`contact-sheet-desktop.png`](contact-sheet-desktop.png) |
| 移动 9 幕总览 | [`contact-sheet-mobile.png`](contact-sheet-mobile.png) |
| 桌面成品原图 1440×900 | `shots/final-01-hero.png`、`final-02-atlas.png`、`final-02b-atlas-product.png`、`final-03-deck-sense.png`、`final-04-deck-reason.png`、`final-05-deck-act.png`、`final-06-scale.png`、`final-07-access.png`、`final-08-access-success.png` |
| 移动成品原图 390×844 @2x | `shots/final-m-hero.png`、`final-m-menu.png`、`final-m-atlas-top.png`、`final-m-atlas-stage.png`、`final-m-deck-sense.png`、`final-m-deck-reason.png`、`final-m-deck-act.png`、`final-m-scale.png`、`final-m-access.png`、`final-m-access-success.png` |

### 还原度自评（对照 01 效果图）

**高度还原**
- Didone 正/斜双行巨字 `SEE / EVERYTHING` 的尺幅关系、倾斜、暖象牙色、左对齐负空间与相位；`DATA INTELLIGENCE, REIMAGINED` 金点 kicker、渐隐金线、`THE OBSERVATORY FOR EVERY SIGNAL.` 及底部指标/播放钮的位置与微标字距；
- 右侧黑曜石黑太阳的位置、占比、近黑球体 + 高亮金环 + 体积光晕 + 光束十字 + 左侧/上方日冕丝；
- 吸积盘由右上穿过黑日下缘、流向左下的整体走势与熔金主色；红色/品红星云与电青/紫云气的宝石色相；
- 顶栏、竖排 `01 — OBSERVE`、注释微标与底部三枚指标的金/象牙仪表质感；
- 首屏标题在每个断点的单行排布与右边缘安全距离。

**主动转译 / 差异**
- 星云与吸积盘是实时 WebGL 程序化生成，不是静态 AI 插画：星云比参考更柔和、少一些超细雕刻纹理；这是实时性与 60fps 的取舍（在 1440×900 / 手机 / 自动画质下均约 60fps）；
- 黑日位置/盘面倾角可拖动改变，因此用户每次看到的星象略有不同；参考的固定构图是默认预设；
- 导航在 1448 宽参考中起始于中部，本实现居中排列；`REQUEST ACCESS`、SOUND、菜单等为实际可用控件；
- `EVERYTHING` 与黑日左缘的重叠略多（本实现标题 1440 宽时约 61% W；参考约 57% W），是为了给左侧中文副句、底线与 16:10 桌面留足安全区；在 1024×768 与 1280×720 已回归检查无溢出；
- 在参考首屏之外，Atlas/Deck/Scale/Access 四幕完全延展同一套设计语法（Bodoni 大标题、渐变强调句、微标金线、玻璃仪器、星图/圆盘/星云），并按用户「不克制、不收敛」要求把每幕都做成可停留的互动。

### 移动端策略

- ≤900px：首屏仍为粘性 170svh；Atlas/Deck/Scale 改为文档流（`height:auto`、`.pin` 相对定位、`overflow:visible`），因此信息密度高的仪器面板不会在 667/640 高度被裁切；`measureLayout` 用真实 `offsetTop/offsetHeight` 驱动背景阶段；
- Hero：`SEE` 18.5vw / `EVERYTHING` 14vw（≤420px 时 18vw / 13.7vw；≤700px 高度时 17vw / 13.4vw）；三视口实测标题完全在视口内；
- Deck：tabs 三枚等高横排；切换镜头后自动将仪表面板滚入视口中心；Reason 回答底部指标改为可换行、图表自适应；Act 状态行独占一行、结果标签允许换行；这些均针对实拍发现的裁切修复；
- 菜单、Dossier、Scale、Access、Footer 均实拍检查，380px 以下 360 宽度仍无横向溢出。

---

## 7. 验收期间发现并修复的问题

| # | 现象 | 根因 | 修复 |
|---|---|---|---|
| 1 | 首次 WebGL 渲染实际上显示的是 CSS fallback | 片元着色器里 `rr`（vec2 扭曲噪声）与后文 `float rr`（盘半径）重名，编译失败被回退逻辑接住；页面无报错但没跑 GL | 重命名为 `rdisk`；并把“GL 必须为 true”加入自动断言 |
| 2 | 黑太阳内部发白、被盘雾遮住 | 日冕 `halo/wideHalo/rays` 以 `exp(-max(rs-R,0))` 计算，在球体内部恒为 1，叠加把黑体冲成亮米色 | 增加 `outside=smoothstep(R-.0016,R+.0016,rs)` 掩码；halo/wide/rays 只在球外叠加，薄环与高光仍跨边缘；黑体先混合再叠加前置盘面 |
| 3 | 整体偏粉/粉彩、金色数据盘不够「熔金」 | 多色相加 + Filmic 压缩使高光去饱和；粒子白色核心过大 | 重做 7 停饱和光谱；降低高光气相与白色混合；粒子改用暖色核心（smoothstep 0.085）；70%+ 暖金配色；局部暗化日食周域；后期 gamma 1.055、饱和度 1.26 |
| 4 | 星云缺少参考中的玫瑰/金复杂色与蓝色对比 | 色相场大多落在暖区、缺少冷色 | 重排饱和度光谱、近太阳暖化域缩至 3R；加入高空「蓝宝石云袋」；星点层密度与亮度提升（3 层星点 + 3 层十字星芒） |
| 5 | Hero 标题压住黑日过多、整体比例偏小 | 初版标题字号 10.5vw，太阳中心 0.675 | 标题降至 9.5vw、太阳 preset 移右至 0.70 并扩至 .205H；加入两枚环上镜面耀斑与十字光 |
| 6 | 滚动后 `activeAct` 始终为 0、竖向标签/导航不更新、Hero 拖拽在其他幕也生效 | `state.boundaries = acts.map(a => a.top)` 映射的是 DOM 元素（无 `.top`），得到 undefined→NaN，比较永远 false；背景由于有 fallback 看似正常 | 改为 `acts.map(el => el.offsetTop)`；`activeAct`、edge label、nav、拖拽作用域由此正确 |
| 7 | 光标在拖拽/悬停 Atlas 后停留在旧标签（如 `DRAG TO ORBIT` / `TRACE SIGNAL`） | `cursorOverride` 没有 owner 与全局清理，Canvas pointerleave 在指针捕获场景不稳定 | `setCursorOverride(label, active, owner)`，全局 pointermove 离开 Atlas 时清除 atlas owner；拖拽分支即时刷新视觉 |
| 8 | 初次进入页面尚未移动指针时系统光标可能被隐藏而自定义光标不可见 | `has-cursor` 在初始化时就加在 `<html>` | 改为仅在 pointer 进入且自定义光标真正显示后才加 `has-cursor`；离开/减少动态/触屏时移除 |
| 9 | 移动端 `EVERYTHING` 被右侧截断（初版 19.2vw） | 移动端沿用了统一超大字号 | 改为 SEE 18.5vw / EVERYTHING 14vw（更小高度单独覆盖）；三视口实测 `.ch` 全部在视口内并加断言 |
| 10 | 移动端成功文案/Reason 指标/Act 标签被裁切 | Reason `.answer__metric` 的 `nowrap` + 固定 flex 比例把图表/指标挤出卡片；Act 状态与结果三个 nowrap 列相撞 | 移动端 `.answer__bottom` 允许换行、metric 换行对齐右；`.act__controls` 状态独占一行、结果 label 允许两行；实测补齐 |
| 11 | 移动端触摸目标过小（sound 28×31、domain 高 33、dossier next 高 21、footer 链接高 14） | 桌面尺寸直接沿用 | 移动专属尺寸：sound ≥40×40、domain 40、deck-tab 44、deck-action 44、playbook 36、ask-chip 34、next ≥40、footer 链接 38；`mobile-probe` `smallTargets=[]` |
| 12 | SENSE Surge 后 0.25s 读数已是 2.8T | surge 值即时衰减 | 增加 0.85s hold 再回落，主读数保持 2.9T，按钮 1.75s 后复位 |
| 13 | Scale 计数断言偶发早于完成（读到 99.819） | 平滑滚动 + 进入视口才启动 + 1.7s 时长，测试等待不足 | 启动阈值提前至 `top < .95vh`、时长缩短至 1.45s，测试等待 `SCALE.counted` 状态；最终 1.2/99.999/142 精确 |
| 14 | 无 JS 时首屏/正文可读但大段空白 | 粘性段高度在无 JS 下仍占 170vh | `html:not(.js) .pin` 改为相对定位自动高、.act 高度 auto；各幕 100svh 自然流式，noscript 提示显示 |
| 15 | 自定义光标在触屏/减少动态下可能遮挡 / 焦点不可见 | 之前只依赖 media query 的初始匹配 | `initCursor` 运行时读取 `(pointer:fine)` 与 `reduced`；CSS display:none + JS 禁用；menu-btn 焦点改为统一青色 2px 轮廓；sound-btn 加 aria-label |

---

## 8. 已知限制与后续可做

1. **Reason 为本地模拟**：固定信号库 + 关键词匹配返回 4 类回答与通用回退；不是真实模型。接入真实 LLM/检索时，保持 `.answer__scan` / `aria-live` 与错误状态即可替换 `RESPONSES/FALLBACK_RESPONSE`。
2. **Atlas 3D 旋转仅指针/触屏拖拽**：键盘用户可用领域筛选与 NEXT SIGNAL 巡游 142 个信号的全部档案；若要完整键盘 3D，可为 canvas 添加方向键 yaw/pitch 操作与 `aria-activedescendant` 列表。
3. **WebGL fallback 为静态 CSS 星云**：保留构图与可读性，但无 GPU 粒子和吸积盘气体。低端集显可走自动降分辨率，若完全无 WebGL 则无法享受动效主峰（文案与所有 DOM/2D 模块仍可用）。
4. **中文字体未自托管**：当前依赖系统 `Noto Serif SC` / 华文中宋回退；复制到无中文字体的系统可能出现字形回退差异（拉丁字体已完整自托管，离线 file:// 验证通过）。若要跨平台像素一致，可对 Noto Serif SC 做字体子集并加入 `assets/fonts`。
5. **音频是程序化合成**：非真人录音/音乐；无 AudioContext 的浏览器会禁用按钮并显示 `SOUND —`，不影响其他功能。
6. **性能样本单机单浏览器**：RTX 4060 Laptop 上的 Chromium D3D11 结果；实际移动设备/集显请以 `?debug=1` 观察，自适应缩放会按阈值介入。Desktop access 窗口出现一次 55.1fps 均值（p95 正常），如持续低帧可考虑将自适应采样窗口改为时间加权均值。
7. **单文件约 450KB**：主要由 4 个内联字体（约 145KB）、CSS（87KB）与含 GLSL 的 JS（约 200KB+）组成；远低于 1.5MB 目标，但不追求小游戏式的极简体积。

---

## 9. 验收结论

- 视觉：首屏与参考构图、字体、配色、日食/吸积盘/星云母题高度一致，并通过实时 shader 增加可交互的维度；后续四幕延续同一设计语法且每幕有独立 L1/L2/L3 互动，无「首屏热闹、后面静态」问题。
- 功能：**110 条断言全部通过**，桌面、三档移动视口、键盘、减动、无 JS、无 WebGL、离线 file:// 全部可用，无控制台报错。
- 性能：五幕绝大多数采样窗口稳定 60fps，移动端 60fps，压力峰值 174 枚星火 + 6 环仍 60fps，自动画质未需降质。
- 交付：`ORBITAL.html` 单文件离线可开，`README.md`、联系表、截图、验收报告、复现脚本与原始性能 JSON 齐全。

**ACCEPTANCE RESULT: ALL SUITES GREEN.**
