# AOSP 移植纪律与候选池终局核销（#147 收口）

> ⛔ **全局基准铁律（2026-12-05 用户二次强调，长期有效）**：一切参照基准按 **AOSP `android-17.0.0_r1`** 源码（Kotlin/Java/XML），官方 Web 版已有取舍、不得当真值；类原生系统（Pixel / LineageOS 等）可作同源旁证，冲突时以 AOSP 17 为准。全文见 **#18 §15** / `docs/aosp-porting-discipline.md` / `md3e-aosp-sources` README。

## ⛔ 全局基准铁律（用户 2026-12-05 二次强调 · 长期有效 · 跨仓库通用）

**一切参照基准 = AOSP 源码，版本锁定 `android-17.0.0_r1`（tag `94b4c163`，26Q2-release）。**

1. **官方 Web 版不是基准**：`@material/web`、Material Design 3 官网的 Web 组件 / 曲线 / 令牌表，是**为浏览器做过取舍的二次改造**（官方 Web conversion table 只是「用曲线尽量模拟弹簧」的等效近似）。可看效果、找线索，**不得当作真值，不得据此判定「源码就是这样」**。
2. **真值来源**：AOSP `frameworks/base`（含 `packages/SystemUI`、`packages/EasterEgg/landroid`）、`packages/apps/ThemePicker` / `WallpaperPicker2`、MDC-Android、androidx Compose material3、MCU 的 **Kotlin / Java / XML / res** 原文；常量、状态机、动效 spec 逐字照抄。
3. **类原生系统也可看**：Pixel 出厂实现、LineageOS 等类原生 ROM 的 framework / SystemUI 实现属同源旁证，可交叉验证；与 AOSP 冲突时**仍以 AOSP 17 为准**。
4. **取证通道（2026-12-06 三家实测更正）**：BFSU `mirrors.bfsu.edu.cn/git/AOSP` / TUNA `mirrors.tuna.tsinghua.edu.cn/git/AOSP` / USTC `mirrors.ustc.edu.cn/aosp` **三家均已同步 A17**，`git ls-remote` 只读 ref 广告全部 rc=0、SHA 逐字一致；按需取 blob 用 `git clone --filter=blob:none`。pack 阶段的 I/O 失败 / sparse 405 是通道问题，**不是源端没同步**，不得据此下「镜像没 A17」的结论。

   | 项目 | A17 r1 tag | peeled | r2 tag | peeled |
   |---|---|---|---|---|
   | `platform/manifest` | `7a9e46ba` | `5bc9a7ce` | `d40c0472` | `8946a827` |
   | `platform/frameworks/base` | `23149ba1` | `94b4c163` | `7ebd30a3` | `008444ab` |

   （旧记录把 `94b4c163` 写成 manifest commit，实为 **frameworks/base** 的 peeled commit，已更正。）分支另有 `android17-qpr2-release` `ca5ae5d0` / `008444ab`、`android17-release`、`android17-security-release`。
   真正停更在 A16 的只有 GitHub `aosp-mirror`（2025-11-12，无 17 tag），不可用于 A17；`android.googlesource.com` / `cs.android.com` / `dl.google.com` / `maven.google.com` 本侧 403 `policy_default_denied`，`git://` 9418 假通，不走 Gitiles `?format=TEXT` 单文件接口。
5. **已落地的本地真源**：`ariefenv-hash/md3e-aosp-sources` → `A17_SOURCES.tsv` / `aosp17/`（103 文件，逐文件 sha256 见 `manifest.a17.sha256`）；本仓 `docs/reference/frameworks-base/android17-ripple/` 另收 **AOSP17 framework 涟漪四份官方原文逐字副本** + `A17_RIPPLE_TRUTH.md` 逐值表（含 `0x8dffffff` / 450 / 375 / 7000 / 2.3 / 2.1 / MAX_RIPPLES=10 与三处证伪），由 `git show 94b4c163:<path>` 导出。
6. 语义冲突（如「平滑不突兀」与源码 spring 过冲）时：**先按源码落地并标注差异**，交用户裁决；不擅自用 Web 版或自创参数替换。

> 本条覆盖并升级 `md3e-try` README「铁律 6」（2026-11-28）。所有新会话、新仓库、新移植一律先读本条。


> **本文补的是 #147 正文「筛选判据建议固化为纪律」那一块**——首盘（v8.93）与 R95 / R103 两度对账盘点都做了「池面对账 + 核销 + 增补」，但判据与纪律一直只活在议题正文和评论里，从未落成仓内文档。本文不再做第四轮盘点，只固化规则 + 给一次终局状态。

## 一、筛选判据（立项前必过）

**优先选 · 可 1:1 逐字译**

- 纯 Kotlin / Java，无 `Context` / `View` / `Binder` / `Handler` 依赖
- 输入输出为数值或数据结构
- 行数 < 500

**不选**

- 依赖 `Canvas` 绘制、而 md3 已有等价 CSS 实现（除非形态差异大到必须换）
- 依赖系统服务：`AudioService` / `WindowManager` / `PackageManager` 等
- 依赖真实窗口管理架构（leash / SurfaceControl / 跨进程 Binder）的机制 —— 详见 #76「移植边界依据」，这类在网页里没有对应物，去找对标只会白费功夫

**复用基建**：`js/aosp/interpolators.js` 已导出 `cubicBezier` / `pathInterpolator` / `EMPHASIZED` / `STANDARD` / `FAST_OUT_SLOW_IN`。新移植**必须复用**，不得另起炉灶。

## 二、三条纪律

1. **每个移植必须留源锚**。文件头写清「源文件路径 + 关键常量出处」，范式见 `js/aosp/shade-interpolation.js` 头注。反面教材 #135：设置图标注释 34/40 与实现不符、源锚缺失导致落地缩水。
2. **注释必须等于代码**。#140（注释「pill 顶」实为中心）、#142（注释七态实为四态）、#135（注释 40dp 实为 34px）连续三处注释超前于实现。仓内已有 `check:comments`（`scripts/check-comment-claims.mjs`）做数值声明失配门禁，新增移植须过闸。
3. **优先补「已移植但未完整」**，再开新坑。#143（圆角弹簧分态）、#142（缺两态）这类性价比高于新增候选。

## 三、池面终局状态（v11.22 实读，不再逐轮盘点）

- `aosp-desktop/js/aosp/` **68 个模块**（首盘 9 → R95 55 → R103 58 → 现 68），范式已从「能跑通」进入流水线化。
- **首盘第二节候选表**：`ShadeInterpolation.kt` → `shade-interpolation.js`（#144）✅；`FontInterpolator.kt` → `font-interpolator.js` + `font-variation-utils.js` ✅；`BackTransformation.kt` / `BackAnimationSpec.kt` → `back-animation.js` ✅；`TextInterpolator.kt` / `TextAnimator.kt` 与字体同域，留待评估。4 组**全部有落点**。
- **首盘第三节「下一轮待探测」6 项原料已全部入库**（`docs/reference/frameworks-base/SystemUI/...`）：

| 候选 | 仓内原料 |
|---|---|
| `NotificationRoundnessManager.java` | ✅ `statusbar/notification/stack/` |
| `NotificationStackSizeCalculator.kt` | ✅ 同目录 |
| `AnimationFilter.java` / `AnimationProperties.java` | ✅ 同目录（2 件） |
| `ViewHierarchyAnimator.kt` | ✅ `animation/` |
| `TransitionAnimator.kt` | ⚠️ 同目录实存 `DelegateTransitionAnimatorController.kt` / `ViewDialogTransitionAnimatorController.kt`，**无同名 `TransitionAnimator.kt`** —— 立题时须按实存文件重取锚，勿照抄议题旧名 |

> 原料已在库 = 「不建议直接开工」的门槛已消除，按需立卡即可，**不再保持一个常设盘点议题**。

## 四、与既有文档的关系

| 文档 | 分工 |
|---|---|
| `docs/reference/README.md` | 原料库索引（拉了什么、服务哪条议题） |
| `docs/aosp-porting-discipline.md`（本文） | 判据 + 纪律 + 池面终局 |
| `docs/test-naming-evergreen.md` | 测试命名常青 / 快照分档（#291） |
| #76 议题 | 移植边界（哪些是架构限制、哪些应保留超越） |
| #265 议题 | 动手前阅读清单规则 |

## 五、后续约定

- 新候选**按需立卡**（各自编号，如 #144 / #145 / #146），不再追加「第 N 度对账增补盘点」评论——前三轮已把池面从 9 核到 68，重复盘点只会制造理解困惑。
- 立卡时把本文 §一 判据、§二 三条纪律写进验收清单。
- 本文零代码改动、零滚版；`docs/index.md` 由 `audit-docs-index.mjs --write` 同步。

## 六、验收

- [x] 筛选判据 / 三条纪律从议题正文固化为仓内文档
- [x] 68 模块池面 + 第二节候选 + 第三节 6 项原料逐项实读核销
- [x] `TransitionAnimator.kt` 名称偏差如实登记（不静默照抄）
- [x] 明确「停止逐轮盘点」，避免第四轮重复
- [x] 零运行时代码改动

关联：#147 / #144 / #145 / #146 / #135 / #140 / #142 / #143 / #76 / #265 / #291

## 六、视觉样式唯一真源（2026-12-06 用户指令「先统一所有视觉样式的来源」）

**唯一出口**：`aosp-desktop/js/aosp/visual-tokens.js`。所有视觉样式取值（色板、形状、
圆角、动效曲线、弹簧档位、涟漪常量、状态层）一律从此处 `import`，禁止在组件 /
CSS / 应用内另写第二份。该文件**只 re-export 已考证的真值，不定义新数值**。

**CSS 令牌唯一真源**：`aosp-desktop/apps/_shared/md3-tokens.css`（41 个 iframe 子应用
挂载）。宿主 `css/md3-theme.css :root`、`js/theme-engine.js` 运行时注入、
`css/theme-mode.css` 浅色覆盖必须与之逐字同值。本轮实测出 **27 个漂移角色**
（`--md-primary` 80%32% vs 82%36%、`--md-surface` 20%7% vs 18%8%、
`--md-outline` 10%45% vs 10%48% 等），已全部对齐；`tests/md3-tokens.test.js`
新增第四方一致性断言钉死，防止回归。

**本轮从 `md3e-try/drop-in` 仅接入的关键文件**（esbuild 逐字转译，仅擦除 TS 类型；
不含 26 个展示组件、不含字体、不含 CDN、不含 `lib/publicPath.ts`）：

| 接入件 | drop-in 源 | 补齐的视觉维度 |
|---|---|---|
| `material-shapes.js` | `materialShapes.ts` | 35 形状底板 + Morph（md3 此前完全缺） |
| `monet-style-spec.js` | `monetStyleSpec.ts` + `dynamicColor.ts`(内联依赖) | AOSP17 ThemePicker 风格 spec + 四象限三色拼盘 |
| `spring-presets.js` | `springPresets.ts` | androidx 弹簧档位表 |
| `m3-spring-spec.js` | `spring.ts` + `romSystemModules.ts` | M3 expressive / back 弹簧档 |

`dynamicColor.ts` **未整包接入** —— md3 已有 `aosp/monet.js`（HCT/CAM16/TonalPalette）
作为色彩唯一实现线，整包搬入会制造第二份 HCT。`interpolators.ts` 同样未接入，
仅在 `aosp/interpolators.js` 补 `BACK_PROGRESS_INTERPOLATOR` / `EMPHASIZED_INTERPOLATOR`
两条别名（后者与既有 `EMPHASIZED_PATH` 是同一条 AOSP17 `R.interpolator.emphasized`）。

**sparkle 统一**：AOSP17 `RippleDrawable.java` L159 `DEFAULT_EFFECT_COLOR = 0x8dffffff`。
此前 `ripple-fx.js` 会话内硬写 `0.90`、`expressive-ripple.js` 构造默认 `0xE6FFFFFF`、
`m3e-ripple.js` 镜像 `0.90`，与开关状态层的 `0.553` 并存 → 设置页点击观感割裂。
本轮全部收敛到 `AOSP_SPARKLE_COLOR`；classic script 通道保留**镜像**并头注钉死来源。

**字体不在本轮范围**（用户「字体后续再说」）：`OnlineFontLibrary` /
`VariableFontPlayground` / `@import` 字体 CSS / `--md-font` 一律未动、未接入。
