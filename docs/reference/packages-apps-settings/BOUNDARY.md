# AOSP17 Settings 真源边界（P0′ 开工口径）

本件只登记**可复核的取证结果与施工边界**，不改写任何页面真值。设立原因：设置重构前
需先回答「结构可以拆到什么程度、哪些东西没有真值不许动」。

## 一、真源坐标（只读通道实证，2026-12-19）

镜像主通道 BFSU、备选 TUNA 的 `git ls-remote` 均 200（USTC 本侧 403，非源端停更）：

```
https://mirrors.bfsu.edu.cn/git/AOSP/platform/packages/apps/Settings.git
https://mirrors.tuna.tsinghua.edu.cn/git/AOSP/platform/packages/apps/Settings.git
git ls-remote --tags <url>
```

命中（BFSU，与 TUNA 同值）：

| tag | annotated | peeled commit |
|---|---|---|
| `android-17.0.0_r1` | `98d97c43ec22…` | `213829fb67f5e070029e0513a088f31bc8f5c1ed` |
| `android-17.0.0_r2` | `4fb53f237a03…` | `b4105a769c098f3a9e80f4f97487cde1118c9ffd` |

commit object 可通，`cat-file -p 213829fb…` 返回：
`tree f41bf360ab496bb4c018a33f93b74858b8ed223c`、
`author Android Build Coastguard Worker … 1778818829 -0700`、
`Merge cherrypicks of ['googleplex-android-review.googlesource.com/39892028'] into 26Q2-release.`、
`Change-Id: Icfcf4010fa82e60a6562431f3102e0c3d94b8a2b`。

> 注：`213829fb…` 是 **packages/apps/Settings** 的 r1 peeled commit；与 `94b4c163`
> （platform/frameworks/base）不是同一仓库，勿混用。

## 二、已入库真源（4 件）

`color-and-motion/` 下 4 个 XML，AOSP Apache-2.0 头注完整：

- `accessibility_color_and_motion.xml`
- `accessibility_color_inversion_settings.xml`
- `accessibility_daltonizer_settings.xml`
- `accessibility_text_reading_options.xml`

覆盖车道仅为「无障碍 · 色彩与动效」，**不足以**支撑 37 个设置页的结构真值判定。

## 三、通道限制（本侧实证，非源端问题）

三家都同步了 A17（ref 广告逐字一致），但本侧出口在 **pack 阶段**取不回大对象集：

- `--filter=blob:none --no-checkout` clone：`cannot pread pack file: Input/output error` /
  `fetch-pack: invalid index-pack output`
- `--filter=tree:0 --depth=1` 单 commit fetch 成功（pack 334 B）；随后 `ls-tree`
  按需拉 tree 时同样失败
- 残留临时 pack 两例：`419369 B`（1530 objects，`index-pack` 报 `early EOF`）、
  `180292181 B`（`PACK v2 / 1008275 objects`，末 20 B trailer `d7bc65…` 与
  `sha1(pack[:-20]) = c52bd6…` 不符，即数据流被截断）
- `mirrors.bfsu.edu.cn/.../plain/...` cgit 风格原文件 404，TUNA 同路径 403

结论：**ref 广告 / commit 元信息可复核，tree 与 blob 逐字取回不可达**。此前把此类
失败记成「源端没同步 A16」是误判，已在纪律文档更正，本件不再重复。

## 四、施工边界（P2′ 起生效，硬约束）

1. **只允许等价搬迁**：文件拆分、常量单源化、类名替换、样式令牌化、生成件重锚。
   搬迁前后 DOM 结构、文案、页面顺序、交互契约必须逐字等价。
2. **无真源不改真值**：37 页的分组、条目文字、顺序、href/深链、id/data-* 一律不动；
   `settings.js` 头部既有「`AppDashboardFragment apps.xml 1:1`」等登记属历史声称，
   本轮既不复核也不翻新，不拿它当施工依据。
3. **勾叉保持**：开关统一层的官方 Check/X path 与 `m3e-controls.css` 唯一实现线不动。
4. **字体/组件封存不变**：试验田 26 组件、在线字体馆、`lib/publicPath.ts` 仍按 §7 封存。
5. **待补真源再解禁**：将来若通道打通，按 `android-17.0.0_r1` 逐字导出目标 XML 入库后，
   才允许以真值驱动页面结构对齐；在此之前任何「看起来更顺手」的页面改动都属改良，不做。

## 五、验收衔接

P1′ 的 `gen-settings-structure.mjs` 只量**结构收敛维度**（行数 / 内联样式 / 内联脚本 /
页面单源化 / 控件类名 / 自造样式残留），不量页面真值是否符合 AOSP —— 因为本件已判定
当前无完整真源可依。生成件 `--check` 与基线回退闸是 P2′ 改完即验的唯依据。

## 五、P3′ 控件实现线裁决（2026-12-19，终裁）

审查期曾把「45 `md3-switch` / 33 `md3-slider`，0 `m3e-*`」记为待统一的旧类名。
实测后**更正**：宿主 `css/md3-theme.css` 的 `.md3-switch` 并非旧版本残留，而是
AOSP17 官方 Check/X 勾叉款的**另一条渲染通道**，与统一层
`apps/_shared/m3e-controls.css` 的 `.m3e-switch` 逐值同源。

### 5.1 逐值同源对照（唯一数值定义处 = 统一层 `:root`）

| AOSP17 真值 | 统一层 `--m3e-*` | 宿主 `.md3-switch` / `m3-controls.js` |
|---|---|---|
| Track 52×32 | `52px / 32px` | `width: 52px; height: 32px` |
| 两态同尺寸 24dp | `--m3e-switch-thumb: 24px` | `.thumb width/height: 24px`、`THUMB_REST` |
| 按压 28dp | `--m3e-switch-thumb-pressed: 28px` | 弹簧 `sizeSpring` / 28dp 按压几何 |
| 球心极点 16 / 36 | `--m3e-switch-travel-min/max` | `translate(4px,-12px)` / `translate(24px,-12px)`（球左缘 4 / 24 → 球心 16 / 36） |
| TrackOutline 2dp | `--m3e-switch-border: 2px` | `.slider border: 2px` + `left:-2px` 描边补偿 |
| 图标盒 16dp | `--m3e-switch-icon: 16px` | `.a17-thumb-icon width/height: 16px` |
| 状态层 40dp | `--m3e-switch-state-layer: 40px` | `.m3-state-layer 40×40`，hover 8% / pressed 12% |
| Check / X 官方 path | `--m3e-icon-check/close`（materialSymbols.ts） | `m3-controls.js initM3Switch` 注入**同一份** pathData，`viewBox 0 -960 960 960` |

`m3-controls.js` 头注自述「唯一来源 = `_shared/m3e-controls.css` 的 --m3e-icon-check /
--m3e-icon-close … 全库不再有任何第二套图标路径或字符 ✓/✕」；宿主 `index.html` 同时加载
`apps/_shared/md3-tokens.css` 与 `css/md3-theme.css`（后者 `@import` 统一层）。
即：**数值与图标只有一份真值，两个渲染通道各自消费它**。

### 5.2 为何是两条通道而非「第二份实现」

- `.m3e-switch`：单元素 `<input type="checkbox" class="m3e-switch">`，`::before` 球 +
  `::after` mask 图标，纯 CSS 驱动，服务 41/41 iframe 与全局替换场景。
- `.md3-switch`：`<label class="md3-switch"><input><span class="slider"><span class="thumb">…`
  复合 DOM，由 `m3-controls.js` 的 RK4 弹簧（`FastSpatial ζ0.6/k800`）逐帧驱动 offset/size，
  并承载 `.m3-state-layer` 星斑状态层 canvas（WebGL2 `RippleShader.java` 直译通道）。
  CSS `transition:none` 下仍可动，正是 §7.2 记录的「清缓存后仍只见圆角变换」根治点。

两者职责不重叠：**纯 CSS 通道无法承载星斑 canvas 与逐帧弹簧**，复合 DOM 通道也
不该退化成 `appearance:none` 单元素。这不是冗余，是同一真值的两个必要宿主干道。

### 5.3 终裁

1. **不做类名替换**：把 settings 簇 43 处 `.md3-switch` 换成 `.m3e-switch` 需同时改 DOM
   结构、`m3-controls.js` 扫描器（`querySelectorAll('.md3-switch')`）、RK4 弹簧绑定、
   `setSwitchChecked` window 桥、星斑 canvas 挂载点与约 2647 条字符串锚 —— 违反 §4
   「只允许等价搬迁」与「无真源不改真值」，且会直接丢掉用户反复要求的手感与勾叉。
2. **勾叉保持**：官方 Material Symbols Check/X path 两通道同源，零字符 `✓/✕`；按用户
   「除了开关小球用有勾叉样式」的例外硬约束不动。
3. **统一来源的落地方式**：数值定义唯一在统一层，宿主侧逐值消费/镜像；新增
   `tests/settings-controls-verdict.test.js` 做**逐值守恒比对**，任一侧漂移或出现第三套
   path 即红。这比批量改类名更严格地守住「所有视觉样式来源统一」。
4. **滑块同理**：`md3-slider` 由 `m3-controls.js` 的 `__md3SliderSet` 桥与统一层 `.mdslider`
   同源几何（`--m3e-slider-*`）驱动，DOM 契约（原生 range）不变，不替换。

### 5.4 与标尺的衔接

`docs/audits/settings-structure.md` 的「不列入判据的登记项」由「留待 P3′ 裁决」更新为
本裁决结论；S1–S6 六维不受影响，P3′ 不新增维度（裁决属边界约束，非结构收敛量）。
