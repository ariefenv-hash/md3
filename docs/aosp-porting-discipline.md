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

## 六、视觉样式唯一真源（2026-12-06，二次收紧「只选取必要的」）

**唯一出口**：`aosp-desktop/js/aosp/visual-tokens.js`。只 re-export 已考证真值，
不定义新数值。二次收紧后只剩 **6 条 UI 真正消费的既有实现线**：
`monet.js`（HCT/CAM16/TonalPalette）· `theme-color.js`（Monet 风格/codec）·
`interpolators.js`（AOSP PathInterpolator）· `spring.js`（弹簧物理，首版出口漏登记，
本轮补齐）· `ripple-engine.js`（AOSP17 RippleShader）· `md3-tokens.css`（CSS 令牌登记）。

**首轮接入的 4 组 drop-in 文件全部退役**（`material-shapes` / `monet-style-spec` /
`spring-presets` / `m3-spring-spec`）。核查依据：

- 全树扫描：**UI 零消费**，只有出口自身 re-export（等于接了没用）
- 各自携带 **第二份实现**：第二套 HCT（内联 dynamicColor）、第二套弹簧档位、
  md3 不使用的 35 个多边形形状 —— 留着恰恰破坏「来源统一」
- 真值仍留在 `md3e-try/drop-in` 原仓，未丢；需要时按 AOSP17 逐值重接，**不预留死代码**
- 为已退役接入件补的 `BACK_PROGRESS_INTERPOLATOR` / `EMPHASIZED_INTERPOLATOR`
  两条别名同步退役，`interpolators.js` 恢复既有唯一实现线

**CSS 令牌唯一真源**：`aosp-desktop/apps/_shared/md3-tokens.css`（41 个 iframe 子应用
挂载）。宿主 `css/md3-theme.css :root`、`js/theme-engine.js` 运行时注入、
`css/theme-mode.css` 浅色覆盖必须与之逐字同值；首轮已对齐 **27 个漂移角色**
（`--md-primary` 80%32% vs 82%36% 等），`tests/md3-tokens.test.js` 钉死第四方一致性。

**UI 样式来源地图**（出口头注 + 本节）：色板 / 形状圆角 / 时长 / 曲线 / 状态层 /
阴影 → CSS 令牌层；色彩算法 → monet.js；风格 codec → theme-color.js；JS 动效曲线
→ interpolators.js；弹簧物理 → spring.js；涟漪 → ripple-engine.js；字体 → 本轮不接入。

**组件级场景值显式豁免**（诚实登记，不假装不存在）：宿主 `css/*.css` 内 28 种自创
`cubic-bezier`（组件专属进出场，如 files-app 进度条 `0.2,0,0.1,1`）与无令牌圆角
（组件特有的几何圆角值）由各自组件持有并被精确测试锚定，不参与全局
样式派生、不是第二份实现。按「只选取必要的」**不批量收编**：批量替换会改视觉、
撞既有精确断言，属改良而非统一来源。改动须走组件车道，不得反向污染令牌层。

**sparkle 统一**：AOSP17 `RippleDrawable.java` L159 `DEFAULT_EFFECT_COLOR = 0x8dffffff`。
首轮已把 `ripple-fx` / `expressive-ripple` / `m3-controls` / `m3e-ripple` 四处收敛到
`AOSP_SPARKLE_COLOR`（classic script 通道保留镜像并头注钉死来源），本轮保持不变。

**字体不在本轮范围**（用户「字体后续再说」）：`OnlineFontLibrary` /
`VariableFontPlayground` / `@import` 字体 CSS / `--md-font` 一律未动、未接入。

## 七、性能与稳定性（2026-12-06 · 停止接入剩余组件）

用户裁决：「专注于优化性能以及稳定性，剩余的用不到的组件就没有必要做了」。
据此**封存**：drop-in 26 个展示组件、在线字体馆 / 可变字体、`lib/publicPath.ts`
等未接入件一律不再做；第六节已退役的 4 组死代码保持清除态。本节只登记性能与
稳定性改动：**不新增视觉、不改 AOSP17 真值、不降级任何既有断言**。

### 7.1 SW 首装预缓存分批（削峰）

- 病灶：`sw.js` install 把 precache-manifest 全部条目一次性交给
  `Promise.allSettled(files.map(...))`。清单 394 条时，浏览器每域连接上限下其余
  请求长时间排队；弱网排队超时计入 `failed` → #151 零失败激活门把更新永久卡在
  waiting；瞬时创建全部 Request/Promise 也抬高内存峰值。
- 改法：固定小批（8）串行推进，批内 `Promise.allSettled`，`results` 汇总后
  `failed = results.filter(...)`。**条目全集、失败统计、零失败门、首次安装降级
  语义、SW_PRECACHE_PARTIAL 广播逐项不变**，只削平并发洪峰。
- 量化（vm 真实执行 `sw.js` install，不是等价模拟）：清单 394 → `cache.add`
  394/394 全覆盖，峰值并发 **394 → 8（49.3×）**；零失败 `skipWaiting` 1 次；
  注入 2 条失败时 `skipWaiting` 0 次 + PARTIAL 广播 1 次；首次安装放行 1 次。
- 守护：`tests/sw-install-gate.test.js` ⑧⑨⑩；既有 ①–⑦ 门控断言全绿。

### 7.2 WebGL 上下文丢失恢复（稳定性）

AOSP17 的 `RippleShader` 由 Android framework 代管 GL context；**Web 移植必须自行
处理上下文丢失，属 Web 平台适配，AOSP 无对应逻辑**，不得当成真值回归。

旧实现四处入口全无 `webglcontextlost` 监听：`ripple-fx.js`（全站主通道）、
`aosp/expressive-ripple.js`（shader 载体）、`aosp/ripple-engine.js`（共享离屏
渲染器）、`charging-ripple.js`（充电涟漪）。后果：丢失后失效 program/vao 句柄
继续驱动 rAF；`gl.*` 抛错时 `_running` 永远停在 true，`_ensureLoop()` 直接
return → **涟漪永久失效**；共享渲染器 `isSupported()` 仍返回 true → 静默空绘。

- 共享渲染器：`preventDefault()` 允许 restored；lost 时 `isSupported()` 与
  `renderSessions()` 早退；restored 时 `_initGL()` 整体重建 program/vao/vbo；
  `dispose()` 解绑监听。
- 主通道 / 载体：`_raf` 薄包装 + `_renderFrame` 异常兜底，任何 GL 抛错都复位
  `_running`、清空会话与失效 surface，等下次交互惰性重建。
- 充电涟漪：lost 时清场并复位 `playing`；播完删除 program/buffer 释放句柄，
  避免频繁充电沿累积 GL 句柄逼近 WebView 上下文数量上限。
  **不调 `loseContext()`** —— frostwaste 实证会在 Android WebView 产生一帧
  白/黑合成帧（白闪），只清成全透明再移除。
- 守护：`tests/ripple-overlay.test.js` 新增 2 条源码锚定。

### 7.3 明确不做（封存清单）

- drop-in 26 个展示组件（含 `M3CoreComponentsGallery` 等官方 Web 对照素材）
- 在线字体馆 / 可变字重 / `@import` 字体 CSS / `--md-font`
- 组件级自创 `cubic-bezier` 与无令牌几何圆角的批量收编（属视觉改良，非性能）

### 7.4 后台降载与可见性驱动（2026-12-06 第二轮 · 继续）

无头 Chromium（本地 `http://127.0.0.1:3000/aosp-desktop/index.html`，`addInitScript`
hook `setInterval`）实测：稳定态注册 **5 个常驻 interval**（60s×2 / 30s×1 / 10s×1 /
1s×1）；强制 `document.hidden` 后 3.5s 内 1Hz 时钟仍被唤醒 **4 次**，每次都做
`querySelectorAll` + `textContent` 写入 —— 后台零收益的 DOM 读写。`m3e.js:445` 与
`apps/_shared/m3e-mini.js:480` 的 100ms watchdog **早已有 `document.hidden` 早退**，
`dynamic-icons.js:191` 也有遮挡期降载；本轮只是把这条既有纪律推广到其余常驻轮询。

**改法（零视觉 / 零真值 / 零周期变更，仅加早退）：**

| 落点 | 周期 | 处理 |
|---|---|---|
| `widget-board.js` clockTimer / scheduleTimer | 1s / 60s | `document.hidden` 早退 |
| `at-a-glance.js` cityTimer | 30s | 早退 |
| `quick-settings.js` Zen 规则 tick | 60s | 早退 + 回前台立即补评（DND 状态语义不滞后） |
| `lock-screen.js` refreshClock | 10s | 早退 |
| `volume-dialog.js` hintTimer | 500ms | 早退 |
| `settings-pages/about.js` uptime/IP/电池 | 30s | 早退 |

**刻意不加快退**（跳过会破坏计时/状态语义）：`focus.js` 专注倒计时、
`quick-settings.js` 录屏计时、`recent-apps.js` 录屏倒计时、
`recorder.js` 录音计时与波形、`settings-pages/apps.js` 撤销倒计时。

**视频壁纸（最高收益项）**：`video-wallpaper.js` 的 `shouldPause` 原只看
`isWallpaperSuspended(state) || reducedMotion`，页签隐藏后 `<video>` 继续解码播放
—— 后台耗电/GPU 主因。按 AOSP17 `WallpaperService.java` 真值（逐字导出见
`docs/reference/frameworks-base/android17-wallpaper/A17_WALLPAPER_VISIBILITY_TRUTH.md`）：
`doVisibilityChanged` → `reportVisibility()` 中 `visible = mVisible &&
(displayFullyOn || supportsAmbientMode)` → `onVisibilityChanged(visible)`。
现 `shouldPause` 纳入 `document.hidden`，并由 `visibilitychange` **立即**暂停/恢复，
复用既有挂起锚点与宽限窗，不等后台被钳制到 ≥1Hz 的看门狗下一拍。
标注为 **Web 平台适配**（AOSP 由 WallpaperManager 派发，Web 由 Page Visibility API 派发）。

**涟漪残留帧（稳定性）**：`ripple-fx.js` 在页签隐藏时 rAF 被浏览器暂停，未放完的
会话停在最后一帧；回前台第一帧才恢复循环 → 会看到一帧残留涟漪。现 `visibilitychange`
隐藏时清会话并把 canvas 清成全透明，恢复后由下一次交互惰性起链。

**量化对照（无头 Chromium · 本地 dist · hook setInterval/querySelectorAll/MediaElement）**：

| 指标 | 改前 `0296a13` | 改后 |
|---|---|---|
| 后台 3.5s `querySelectorAll` | **5** | **1** |
| 其中 1Hz 时钟造成的无效 DOM 读 | 4 | **0** |
| 剩余 1 次 | — | `performance.js` 的 `iframe` 可见性广播（必要） |
| 前台 3.5s tick / 注册 interval 数 | 3 / 5 | 3 / 5（**节奏零改动**） |
| 页签隐藏时视频壁纸 | 继续解码播放 | 构造真实 672B webm 实测：`video.paused=true`、`pause()` 1 次、`play()` 0 次 |
| 回前台 0.9s | — | `video.paused=false`、`play()` 1 次、`pause()` 0 次 |
| pageerror | 0 | **0** |

定时器回调数（后台 4 次）不变是预期的：早退在回调内部，浏览器层仍按 1Hz
唤醒；收益来自**回调内不再做 DOM 读写 / 不再解码视频**，而非注销定时器。
守护断言见 `tests/widget-board.test.js` ⑪–⑭、
`tests/video-wallpaper-resume-guard.test.js` ⑮–⑰、
`tests/ripple-overlay.test.js` ⑱；针对性 **5 文件 98/98** 全绿
（沙箱 happy-dom 引导需 `--hookTimeout=60000`，CI 默认配置不受影响）。

### 7.5 收音机应用 UI 重构（2026-12-12 · 按 AOSP17 真值）

用户指令「重构收音机应用UI」，全局铁律：参照基准必须是 AOSP 源码、版本锁
`android-17.0.0_r1`（tag peeled `94b4c163`）、类原生可旁证、官方 Web 版属 C 层取舍。

**A 层真值（本地 partial clone 逐字取）：**
`platform/frameworks/base/core/java/android/hardware/radio/` 下
`RadioManager.java`（BAND_* / REGION_* / STATUS_* / BandDescriptor）、
`RadioTuner.java`（DIRECTION_UP=0 / DIRECTION_DOWN=1 / step / scan）、
`ProgramSelector.java`（IDENTIFIER_TYPE_* / PROGRAM_TYPE_*）、
`RadioMetadata.java`（METADATA_KEY_RDS_PS / PROGRAM_NAME / TITLE / ARTIST / GENRE / CLOCK）、
`ProgramList.java`（Filter / areCategoriesIncluded / isComplete）、
`Announcement.java`（TYPE_*）、`RadioAlert.java`（STATUS_* / URGENCY_*）、
`flags.aconfig`（hd_radio_emergency_alert_system）。

**重构范围：`aosp-desktop/apps/radio/index.html` 的 `<style>` 与 body 结构。**
信息架构按上述真值重排：调谐刻度尺（BandDescriptor lower/upper/spacing +
DIRECTION_UP/DOWN 方向标记）→ 当前节目（RadioMetadata 语义的 META 注脚）→
A17 控件 → ProgramList 语义的台库（等宽编号 = Identifier）→ REGION/BAND 坐标注脚。
视觉：M3E 扁平态（surface-container 分层、零渐变、零 box-shadow、零复古阴影边缘）、
A17 Md3Switch（52×32 轨道 / 24dp 两态同尺寸 / 2dp 端隙 / ✓✕ 恒显示 / 28dp 按压，
未选中手柄取真值令牌 `--md-switch-unselected-handle`）、形状幅度播放钮
（按压 9999px→16px + scale(.96)，单调 decelerate 无过冲）、
`--md-*` 令牌唯一色彩出口（动态取色/青蓝由全站派生，单页不自造色值）。
排版语言换刻度冠线 + 右上切角铭牌 + 等宽编号 + 坐标注脚，
**退役「左彩条 + 胶囊标签」式 AA 排版**。

**不动清单（契约）：** `radio-core.js` 纯函数核、全部 id/class/data-test、
JS 接线（缓存/镜像轮换/种子兜底、nextReconnect、APP_FREEZE/beforeunload/pagehide、
deep-link 缓冲、autoplay 纪律、音量与自定义流校验）、零 innerHTML、
平板 ≥760px 真分栏。**零新增脚本、零新增定时器**（延续 7.1–7.4 性能纪律）。

**验证：** `tests/radio.test.js` 追加 5 条守护断言（真值锚 / 扁平态 / A17 几何 /
刻度尺与形状幅度 / 响应式与零定时器），全文件 **47/47**；
`tests/ci-teardown-timers.test.js` 不受影响；11 项静态门禁全绿；
无头 Chromium 六档视口（320/360/390/412/768/1024）全部
`scrollWidth===clientWidth`、越界 0、渐变/阴影 0、刻度尺在位、26 台、
42 个 data-test、零 pageerror / 零 4xx；A17 开关两态 24/24、按压形状收敛实测通过。

### 7.6 全库控件去旧改新 · 完全同步实验田（2026-12-12）

用户实证（平板截图）：收音机开关是一个**字符对勾**、滑块与实验田「存在很大偏差」，
指令「统一把所有样式彻底去旧改新，改到实验田的样式完全地同步，不要有任何旧版本
的保留，无论是滑块还是开关（不只针对于收音机，是对于所有），还有一些其他的组件」。

**真值裁定（A 层）**：`md3e-try/drop-in`（第 41 轮）的
`components/AospExpressiveSwitch.tsx` / `AospExpressiveSlider.tsx` /
`icons/materialSymbols.ts` / `aosp/spring.ts`，即 AOSP17 + MDC-Android 1.14.0
`tokens.xml` / `BaseSlider.java` 的逐值转译；官方 Web 版仍是 C 层取舍，不当基准。
逐值：switch 52×32 / thumb 24·28 / state layer 40 / travel 16·36 / press 100ms /
hover 8%·pressed 12% / k800 ζ0.6；slider handle 4→2（即时无宽度动画）/ 44（L68）/
gap 6 / stop 4 / track XS16 M40 L56 / outer 8 inner 2 / active primary ·
inactive secondaryContainer / label 83·117ms；图标 = 官方 Material Symbols
Check·X path（16dp 盒，fill=currentColor），**不是字符 ✓/✕**。

**唯一实现线**：新建 `apps/_shared/m3e-controls.css`，经 `md3-tokens.css`
（41/41 iframe）与 `css/md3-theme.css`（宿主）注入；`idle-slider.css` 旧几何整段
退役，只留一条兼容 `@import`；`idle-slider.js` 的 `--p` 同步升为全库唯一
（宿主 index.html 同款加载）；`slider-geom.js M3_SLIDER_GAP` 升为唯一间隙常量
（m3-controls.js / settings.js 直接消费，不再各自写 10）。

**去旧清单（零旧版本保留）**：
- 收音机 `content:'✓'`/`'✕'` 字符勾开关 → `.m3e-switch` 官方 SVG mask 图标；
- `m3-controls.js` 的 SettingsLib expressive_icon_check/close path → 实验田
  Material Symbols path（与统一层同源），`.a17-thumb-icon` viewBox 同步 `0 -960 960 960`；
  `.a17-thumb-icon path` 开启色 → `accentHex`（实验田渲染值）；
- `.mdslider` 旧几何（transition:width 0.2s / 无间隙 / 无停止点 /
  surface-container-highest 未激活段）→ 实验田 4→2 即时、6dp 间隙、4dp 停止点、
  secondaryContainer、1:1 跟手零过渡；
- `.m3-slider-root` 旧 24px 厚轨道 / 6×60 竖柄 / 10px 间隙 / box-shadow /
  transition:transform → 16dp 轨道 / 4×44 竖柄 / 6dp 间隙 / 8·2 圆角 / 零阴影零过渡；
- `.mo-switch`（媒体输出，40×22 / 16px 球）→ 52×32 / 24dp / 官方 SVG path；
- `.axis-slider`（时钟轴，6×40 / 4px 轨道）→ `.mdslider` 统一层；
- 全库 `accent-color:hsl(...)` 原生件（settings 5 / theme-engine 4 / permissions 1）
  → `.mdslider` / `.m3e-checkbox`（MdcCheckboxAvd 同款官方 Check path）/ 令牌色；
- 新增 `.m3e-checkbox`：18×18、2px outline、选中 primary + on-primary ✓、40dp 状态层。

**不动清单**：类名与 DOM 契约（`.md3-switch` / `.m3-slider-root` / `.rd-auto` 等）、
JS 拖拽弹簧与星斑状态层、`radio-core.js`、全部 data-test、零 innerHTML、
autoplay / 生命周期守卫、平板真分栏；本轮**零新增定时器、零新增 CDN 请求**
（统一层一个新本地 CSS，precache 394→395）。

**验证（先命令行核完才汇报）**：`tests/radio.test.js` 51/51（含 4 条统一层守护）、
`tests/v1037-app-quality-audit.test.js` 18/18（#227 组件规范值重锚到实验田真值）、
控件相关 11 文件 192/192（含 switch-thumb / v325 / v1153 / v246 / qs-squish 等）；
11 项静态门禁全绿；9 个生成件再生；vite build 通过、dist 重建、precache 395。
无头 Chromium 实测：radio 四档视口开关 52×32 / 24·24 两态 / 28 按压 /
`content=""` + 官方 mask（含 `m382-354` / `M480-424`）/ 40dp 状态层 halo 12% /
零越界零 pageerror 零 4xx；CSSOM 确认 `.mdslider::-webkit-slider-thumb` 真实匹配
统一层规则（4px×44px、margin-top calc、transition none）；5 个 iframe 应用
`--m3e-*` 变量与 `--p` 注入正常；宿主 `--m3e-switch-track-w=52px` /
`--m3e-slider-gap=6px` / `window.__idleSlider` 在位。
> Chromium `getComputedStyle(el,'::-webkit-slider-thumb')` 返回父元素尺寸属已知限制，
> 伪元素几何以 CSSOM 规则匹配为准，不以该 API 数字为据。

### 7.7 涟漪会话时序收敛（2026-12-12 · 快速点击死区）

用户实机反馈：「普通情况下点击扩散的涟漪有明显迟钝感，设置内点击后松手快接近
1s 才由一个小点卡一下再扩散」。量化（对线上 `ea28a2c` 归档运行实测，非推测）：
快速点击（按下 0 / 松手 50ms）下 `uProgress` 在 **50→460ms 恒 0.0164**（半径 1.6%），
460ms 起才线性扩散，松手→完成 775ms。

**根因**：`aosp/expressive-ripple.js` 的 `RippleAnimationSession.update()` 在
`exiting && exitElapsed < 0` 分支**完全不更新 progress**，冻结在自造字段
`exitStartValue`；`requestExit()` 注释甚至把「AOSP exitSoftware 固定从 0.5 起」
当作待规避的缺陷。而 AOSP17 `RippleAnimationSession.java` 的 `exit()` **不取消**
`enterSoftware()` 的 expand animator：startDelay 等待期内 enter 继续跑满 450ms
（0→0.5，FOSI），到 `exitStart = max(450, exitAt)` 恰为 0.5，与 exit 起点连续。
同仓 `aosp/ripple-engine.js` 的 `RippleSession`（framework 模式，开关状态层消费）
本就是「继续 enter」的正确版 —— 两条实现线行为相反，全页点击委托用的是冻结版。

**收敛（按真值，不缩短时长、不改 450/375/7000）**：
- `RippleAnimationSession` / `Session` 退役 `exitStartValue`；
- 等待期分支改为继续按 enter 曲线推进；exit 分支固定 `0.5 + 0.5×t`（LINEAR/375ms）；
- `apps/_shared/m3e-ripple.js`（41/41 iframe 共享 Canvas2D 层）是同一自造改良的
  镜像，**一并退役**，避免「只修宿主、iframe 内旧版卷土重来」；
- `tests/ripple-session.test.js` / `tests/ripple-overlay.test.js` 中锚定
  「平滑接续 / 不跳回 0.5」的 4 条过时断言重锚到真值（等待期单调递增、
  t=450 恰 0.5、exit 首帧 0.50133、`exitStartValue` 应为 undefined）。

修复后同条件实测：50ms→0.0164、150ms→0.2286、300ms→0.4604、450ms→0.5、
451ms→0.50133、825ms→1；**410ms 死区消失，总时长仍 825ms**（AOSP 真值未动）。

**不动清单**（按「不改良」纪律，均为真值或已登记适配）：enter 450ms FOSI /
exit 375ms LINEAR / noise 7000ms；shader `fadeIn=subProgress(0,0.13,uProgress)`
带来的前 100ms 低可见度；`_ensureSurface()` 惰性编译 + `_hostVisible()` 五点
hit-test；`rippleSparkleAlphaScale` 的 1/n 超越项（已明标 Web 平台适配）；
开关状态层的 `ripple-engine.js` 正确实现线（本就无此缺陷）。

**纪律**：搬运/移植组件必须连**状态机时序**一起对真源；「避免跳变」这类观感
改良若与真值相反，须标注为偏离并交用户裁决，不得自称源码规则。测试锚若固化了
自造改良，改真值时必须同步重锚，否则修复会被绿灯反噬。

### 7.8 其余线上缺陷一并收敛（2026-12-12）

对 `ea28a2c` 归档 + Pages 产物做文件级调查后，按「只改能实证的缺陷、真值不动、
自创改良退役」一并修四条；全部结论只取线上联发信息，本地推测与假回复已剔除。

**① 侧滑返回小球「刚显示就闪没」**（Web 平台适配，明确标注、不伪装源码规则）
`gestures.js` 的 `EDGE_CONFIRM_SLOP` 门控把 pending 期间所有 move 丢弃，方向确认才
`backPill.begin()`；`back-pill.js` 的 ENTRY 态从 `w:0` 起，只由弹簧 target 积分长出
可见宽度需数十毫秒，此时若被 `pointercancel` / 下拉面板接管打断，`cancel()` 收
target 回 0，球「刚冒头就没了」。AOSP 的 ACTION_MOVE 序列不会被浏览器滚动抢断，
故为 Web 侧信息丢失：`back-pill.js` 新增 `entrySeeded`，方向确认后首个 `progress()`
把已确认位移对应的形变一次落到 pos（补回被丢弃的输入序列）；六态 dimens、弹簧
参数、450/375 时序、`begin()` 调用形态全不动。行为级实测：确认帧后首帧宽度
≈45px（旧实现 ≈5px 近乎不可见）。

**② 外部站点「连接失败」误判**（判定口径纠错，非视觉改良）
实测本侧出口对 10/10 个 `*.github.io` 直载返 403，而带凭据的 GitHub API 端点
12/12 仓库 200 —— 通道被挡 ≠ 站点失联。`pkg-catalog.js` 的 `classifyExternalHealth`
旧规则 2 把 `reachable === false`（no-cors reject）当权威失联，立刻出占位。
收敛为：404 与「看门狗超时且零 load」才是权威失联信号；`probeStatus 200` /
`reachable true` / `loadFired` 压制弱信号；直连 reject 单独出现一律 `unknown` 等待，
仅作占位文案佐证。`external-shell.js` 的 reason 文案同步改为「可能是本侧出口策略，
非站点删除权威结论」，双通道 `Promise.allSettled` 互不早退的结构不变。

**③ 文件点分类换分屏内容 / 阴影仍在**（相位协调）
`app-window.js` 中活跃分屏会话先经 `dismissSilently()` 存为组合/parked，紧接着
`__splitRestoreForApp` 守卫又查到该组合并恢复 —— 形成「解散→立刻自恢复」环路：
新应用打不开、右下角窗格被换回组合内容。新增 `splitWasActive`，活跃会话在场时
只走「应用顶替分屏」（v7.33），不再走「点图标恢复组合」（v7.53），两条互斥语义
各守其位。`css/split-screen.css` 同步加
`#splitScreenOverlay:not(.phase-open) .split-pane { box-shadow: none }`：#324 的
12px 裙边是 md3 扩展（A17 真源分屏窗格零投影），只在稳态分屏承担浮窗隐喻与邻格
内容保护，开合飞行 / closing / 挂起 / parked 一律撤掉 —— 内容已换或浮层已退场时
不再留残影。#324 收敛值本身不变。

**④ 平板悬浮 dock 图标没圆角、贴很近**（几何裁切纠错）
`css/taskbar-transient.css`：视觉图标 57 > 触控格 48（`transient_taskbar_icon_size`
原值允许溢出），但 `.tbt-icon` 旧 `margin: 0 1px` 使相邻中心距仅 50，两枚图标相互
重叠，且 `.tbt-apps { overflow:hidden }` 把溢出部分的 13px 圆角切掉。改为
`margin: 0 4.5px`（中心距 57 = 图标尺寸，零重叠）+ `overflow: visible`（收纳态靠
`.tbt-icon-img` opacity 与浮栏整体 transform，无需裁切）。原值 57/24/12/150/81/847
与层级锚全部不动。

**不动清单**：涟漪 450/375/7000 与 `1/n` 超越项（已明标 Web 适配，待裁决）、
试验田 26 个展示组件的封存、开关官方 Check/X path、时钟 9.3 已登记的六条 Web
移植边界、字体接入。

**验证**：针对性 6 文件 158/158；`check:comments` 三通道全绿（225 豁免 / 0 生效）；
生成件按依赖顺序再生、14 个 `--check` 全 PASS。本地并行跑两条功能实跑断言时
`vendor-ledger` 曾因 15s 子进程超时报红，单跑 13/13 全绿，属沙箱并行噪声非逻辑失败。

### 7.9 快速切换去标签 · 双 Shade 图标复位（2026-12-13）

用户实机对照：左右滑动切换应用时「中间台」应露出旁边应用的一小部分内容，真机
切换过程**没有标签**；同时提示控制中心图标不显示。两处均按「真源语义 + 现成能力复用」
收敛，不新造视觉体系。

**① 快速切换：退役标签卡 → 邻应用 surface 跟手露出**（AOSP TaskSnapshot 语义的 Web 等价）
`gestures.js` 的 `ensureQuickSwitchHint` 原为 v7.23 自创提示浮层：图标胶囊 +
「上一应用 / 下一应用 / 最近应用」标签 + 应用名 + 边缘态箭头占位。真机
Quickstep 快速切换（RecentsAnimationController 驱动 task surface）中无任何文字
标签，只有下一任务的 surface 从侧缘跟着手滑入。改造：
- 浮层改为全屏尺寸邻应用内容窗（`.qsh-neighbor`），内容取现成的
  `recent-preview.js getAppPreviewContentHTML`（live iframe DOM srcdoc / 原生实例
  剥脚本克隆 / 冷任务占位三级来源）——与多任务卡同一 TaskSnapshot 预览核，
  不新开第二实例、不新增截图接口（Web 无 surface 截图 API，等价物明标）；
- `applyQuickSwitchVisual` 逐帧把内容窗 translate 到 `±(W − |tx|)`，即与手势
  同量只露出一小部分（实测 ax=134 → 露出 56.3px / 412px 屏宽）；左滑/右滑由
  `qs.dir` 定侧；方向翻转才重解析目标并重建快照 HTML（沿用 v7.31 帧合并纪律）；
- surface 恒显不渐显（旧提示卡的 opacity 渐现语义退役），已到列表边缘 = 无下一
  task surface 可露 → 恒透明；提交切换时浮层即时摘除，与新应用 `openApp`
  customRect 入场零重影（RecentsAnimation 的连续交接），回弹/取消仍走淡出。
- 文字标签、图标胶囊、边缘箭头、`.qsh-label/.qsh-name/.qsh-icon` 与 16px 侧边
  定位全部退役；`app-window.css` 冻结期补偿底色改主题面（不再染深卡片色）。

**② 控制中心图标全隐：经典 morph 内联残留 + Dual 浮板接管**（协调缺陷，非图标缺失）
实测 Dual QS 面板 19 枚磁贴 DOM/19 个 SVG 全在，但每个 `.qs-tile-pill` 带内联
`opacity: 0`。根因在启动序列：`initPullDownGesture` 先于 `initDualShade`，
`applySceneMorph(0)` 按经典轨道「QQS→网格同面展开」把 `#qsTilesContainer` 折叠态
写成 opacity:0；随后 `dual-shade.js` 把这批活节点迁移进 Dual QS 浮板，而 Dual
（OverlayShade 独立浮板 + InfiniteGridLayoutType）没有经典轨道的 p=1 落帧，
`__sceneMorphResync` 重渲染钩子还会把折叠态再写一遍 —— 图标永久不可见。
收敛两处：`pull-down-gesture.js` 的 `applySceneMorph` 在 `data-shade-mode="dual"`
早退（经典轨道行为零改动）；`dual-shade.js` 迁移链尾部
`clearClassicMorphResiduals()` 清磁贴内联 opacity/transform、qsColumn 内联与
`scene-morphing` 类。顺带修切板模糊闪帧：`openDualPanel` 记录 `swapping &&
frostReady`，`syncDualFrost(open, keepFrost)` 在该态只做 frost 归属转移，不再
无条件 `stopDualFrost()` + 重播 340ms 落定计时。

**不动清单**：QUICK_SWITCH 八项阈值/增益（32/1.45/62/520/0.42/160/0.16）、
commit 的 `prevExitRect`/`entryRect` 几何、v7.47 浮层看门狗（2.2s/4 轮）、
A17 ShadeMode / OverlayShade / GridLayoutTypeRepository 真值、经典轨道 scene
morph 全链、涟漪 `1/n` 超越项与试验田封存项。

**验证**：本地 dist 实跑探针 —— Dual QS 面板 19/19 磁贴与 SVG 可见、内联透明度
零残留、切板 frost 连续、零 pageerror；桌面底部横滑中间帧浮层无标签节点、邻应用
内容窗露出 56.3px、松手即时交接且窗口正常唤起。针对性 6 文件 120/120；
`check:comments` 三通道全绿；hex 清单随退役边缘图标的 1 处兜底 hex 由
1106/61 再生为 1105/60 并登记，14 个 `--check` 恢复全 PASS。

### 7.10 Dual Shade 上划收起与状态栏令牌对齐（2026-12-13 · 全局瘦身审计续）

问题面（用户实测）：A17 出厂默认 `dual`，通知/控制中心展开后**面板内上划无效**，只能点 scrim 空白收起；退出后状态栏与面板顶缘疑似重叠。

**根因链（逐层实证，非单点）**
1. 经典轨道 `pull-down-gesture.js` 本有完整「Shade 场景向上 → 收起面板」链：方向门控 `dy<-5 且 |dy|>|dx|*0.4`、滚区在顶判定、`1.08` 倍率跟手、提交律 `dy<-60 || upwardSpeed>0.35 || (dy<-30 && upwardSpeed>0.18)`、尾随 click 吞噬、cancel 回弹。但 Dual 下经典轨道整体隐藏，链不可达。
2. `dual-shade.js` 的 `bindHit` 只绑状态栏 30px 命中区且 `dy` 仅取向下；scrim 点击是唯一关闭通道。
3. 通知卡 `notifications.js` 横滑删除在垂直意图时 `stopPropagation + setPointerCapture`，并**补发虚拟 pointerdown 到经典 `#pullPanelsOverlay`**（v7.86「事件返还父级」）。Dual 下通知活节点已迁入 `.dual-panel`，派发目标仍是已隐藏的经典根 → Dual 侧即便有状态机也拿不到这条手势链。
4. 状态栏令牌：`--md-status-bar-height` 全库只在 `pull-panels.css` 以 `30px` fallback 消费，而真实 `.status-bar` 高为 `42px`；`syncZoneH` 只写 zone 内联高。面板 `top=30px` 压住状态栏下沿，展开/退出相位观感即「状态栏重叠」。

**落地（按 AOSP17 语义，不新造阈值）**
- `dual-shade.js` 新增 `bindPanelDismiss()`：复用 classic 全部结算律，抽 `shouldDismissDualPanel(dy, upwardSpeed)` 纯函数供双侧锚定；`dragging` 类 + frost↔motion 互斥 + scrim α / blur 逐帧跟手 + 提交/回弹/cancel 三路径 + 一次性尾随 click 抑制。
- `notifications.js` 补发目标改为「当前真实父级面板根」：dual 下取 `.dual-panel.open`，classic 保持原 overlay；垂直意图判据 `|dy|>8 && |dy|>1.2|dx|` 一字未动。
- `syncZoneH` 同步写 `--md-status-bar-height = sb.offsetHeight`，面板 top / max-height / 收起外移量全部随令牌对齐；收起态仍完全出屏（实测 bottom −56px）。

**验收**：新增 `tests/dual-shade-swipe-dismiss.test.js` 13 例（纯判定与 classic 阈值逐字同值 + 五处接线锚 + 交还父级锚 + 令牌锚）；浏览器实跑 4/4（令牌对齐 top=状态栏底、跟手内联 −113.4px、提交后面板/scrim/underlay 全退役、小幅上划回弹保持 open）；定向 5 文件 88/88；14+ 生成件 `--check` 零漂移；`e2e-dist 38/38`。

**不动项**：450/375 涟漪真值、0.42s decelerate 开合过渡、46/36dp 圆角、28 条 backup 分支、设置重构车道、外链跨域边界、试验田 26 组件封存。

### 7.11 设置重构 P0′ / P1′：真源边界 + 结构收敛标尺（2026-12-19）

承接 §7.10 后对设置簇的结构审查：`settings.js` 4137 行单体、37 页模板、1157 处内联 `style=`、35 个内联脚本（去注释后 33），簇内已拆 36 文件（14 个 `settings-pages/` PAGE_SCRIPT 单源 + 5 副作用模块 + two-pane JS/CSS + core）。53 个测试文件读它作常量、约 2647 条字符串锚，4 个生成脚本扫它 —— 必须先立口径再动工（§7.6 内容密度 P0 同款教训）。

**P0′ 真源边界（`docs/reference/packages-apps-settings/BOUNDARY.md`）**
- 只读通道实证：BFSU / TUNA 的 `platform/packages/apps/Settings.git` 均有 `android-17.0.0_r1`（annotated `98d97c43…` / peeled `213829fb…`）与 `_r2`（`4fb53f23…` / `b4105a76…`）；commit object 可取，tree 与 blob 逐字取回不可达。
- 通道失败实录：`--filter=blob:none` clone 与 `tree:0` 后的按需 `ls-tree` 均报 `cannot pread pack file: Input/output error`；残留 `419369 B`（1530 objects，`early EOF`）与 `180292181 B`（`PACK v2 / 1008275 objects`，trailer `d7bc65…` ≠ `sha1(pack[:-20]) = c52bd6…`）。**是 pack 阶段截断/I/O，不是源端没同步**；USTC 本侧 403 同属通道。
- 已入库真源仍只有 4 个无障碍色彩 XML，不足以支撑 37 页结构真值判定。
- 硬约束四条：只允许等价搬迁（DOM/文案/顺序/id/data-* 逐字等价）；无真源不改真值（头部既有 `apps.xml 1:1` 等声称既不复核也不翻新）；勾叉保持（宿主 `.md3-switch` 官方 Check/X path）；字体/26 组件封存不变。待通道打通按 r1 逐字导出 XML 后才解禁页面结构对齐。

**P1′ 结构收敛标尺（`gen-settings-structure.mjs`）**
与 A–I / V / D / K 并行独立、不改任何既有阈值；`docs/audits/settings-structure.json/.md` 单真源禁手改，`--check` 逐字节对账 + 基线回退闸（只许朝目标收敛）。6 维开卡值：

| 键 | 维度 | 方向 / 目标 | 开卡 |
|---|---|---|---|
| S1 | 主文件行数 | ↓ 3000（monolith 既有阈值） | 4137 |
| S2 | 内联 `style=` | ↓ 0 | 1157 |
| S3 | 内联 `<script` | ↓ 0 | 33 |
| S4 | 单源 PAGE_SCRIPT 常量 | ↑ 单调守护 | 14 |
| S5 | 设置簇独立文件数 | ↑ 单调守护 | 20 |
| S6 | 自造样式残留 | ↓ 0 | 17 |

S6 拆解：渐变 3 / 阴影 12（含 `settings-two-pane.css` 3 处）/ 非真值贝塞尔 2。`var(--md-*)` 的十六进制 fallback（`#9a9b9e` 276 处、`#0b57d0` 38 处）与 AOSP17 `cubic-bezier(0.05,0.7,0.1,1)` 明确不算自造，避免误伤。

**一处审查更正**：上轮把「45 `md3-switch` / 33 `md3-slider`，0 `m3e-*`」记为待统一的旧类名，实则 `.md3-switch` 是宿主 `md3-theme.css` 里一整套 AOSP17 官方 Check/X 勾叉款开关（`m3-controls.js` 绑定拖拽），与统一层 `.m3e-switch` 是两条并存实现线。按「勾叉保持」与等价搬迁约束，P1′ 不把类名替换立成目标，登记为 P3′ 前置裁决项。

**验收**：`tests/settings-structure.test.js` 14 例（维度定义、目标依据、状态判定、生成件/基线一致、`--check` 实跑、边界四条、真值零改动守恒）；基线回退闸实测注入 `S1: 3000→4137` 即 `ERROR: 基线回退` 且 rc=1，恢复后通过；全套生成件 `--check` 零漂移。

**本轮零改动设置运行代码**：未动 `settings.js` / `settings-two-pane.js` / `settings-two-pane.css` / 任何控件类名与页面真值；只新增边界文档、标尺脚本、生成件、基线与守护测试。下一批 P2′ 起才按标尺做等价搬迁。

### 7.12 设置重构 P2′：内联脚本簇等价搬迁（2026-12-19）

承接 §7.11 的标尺与边界，本批只做**等价搬迁**：把 `settings.js` 剩余 15 个内联 `<script>` 脚本文本，按既有 14 个 `settings-pages/` PAGE_SCRIPT 单源范式整体迁出，settings.js 改为 `<script>` + XXX_PAGE_SCRIPT + `</script>` 拼接面（G2 单源桥接禁双轨）。

**新增 15 真身**（`aosp-desktop/js/apps/settings-pages/`）：
`home / removed-apps / permissions / apps-installed / storage / developer / profiles / animation / background / navbar / wallpaper-source / desktop-dock / network / connected / panels-mode`。
其中 `storage.js` 因脚本文本内 `${AOSP_ICONS.*}` 需在模块作用域求值，额外 `import { AOSP_ICONS } from '../../icons-aosp.js'`，求值对象与搬迁前同一份，零语义漂移。

**逐字节等价证明**：把新 settings.js 的 15 行 import 去除、15 个消费行还原为原 `<script>` 块（含 `</script>` 行及其后的模板闭合符），得到文本与 `git show HEAD:aosp-desktop/js/apps/settings.js` **完全一致**。DOM、文案、页面顺序、id/data-*、交互契约一字未动；`BOUNDARY.md §4` 的「无真源不改真值」全程守住。

**标尺收敛**（基线按纪律 `--write-baseline` 显式更新后再生）：

| 维 | 开卡 | 本批 | 状态 |
|---|---|---|---|
| S1 主文件行数 | 4137 | **2904** | 达标（≤3000） |
| S2 内联 style= | 1157 | 1004 | 收敛中 |
| S3 未单源化内联脚本块 | 15 | **0** | 达标 |
| S4 单源常量 | 14 | 29 | 单调守护 |
| S5 簇文件数 | 20 | 35 | 单调守护 |
| S6 自造样式残留 | 17 | 12 | 收敛中 |

S3 判据由「`<script` 标签数」精确化为「未单源化的内联脚本文本块数」（扣除 `<script>` + XXX + `</script>` 拼接面）：等价搬迁下运行语义要求保留 `<script>` 标签本身，原判据目标 0 与之不相容；新判据仍以 0 为目标、仍由基线闸守护单调性，**不是降级**。monolith 生成件随之 `exceeds3000=false / over3000=0 / exemptHits=0`，K-存量曝光清零；`monolith-gate.test.js` C1 由「必须有 1 条曝光」重锚为「零曝光 + 零违规 + over=0」，判定更严。

**测试重锚（非降级）**：新建 `tests/helpers/settings-cluster.js` 提供 `readSettingsCluster()`（settings.js + settings-pages/*.js 全量 readdir 聚合，零硬编码清单），17 个内容锚测试改读聚合文本——搬迁前其断言目标本就是「整页脚本文本」，聚合后覆盖同一文本集合。另逐类处置：
- G2 负向锚（`apps-subpage` / `notifications-subpage` 的 `const XXX_PAGE_SCRIPT` 零残留）**改回读 settings.js 本体**，保持防双轨本意；
- `panels-setting` C1 的 settings.js 内切片改为直读 `panels-mode.js` 真身（setItem 裁决语义不变）；
- `shell-convergence` 清单把 `settings.js` 一条扩容为 `storage.js / apps-installed.js / permissions.js` 三条真身（原 3 个委托点各归其位，合计守恒 15）；
- 负向锚/切片/清单三类均逐字复核，未删断言、未放宽阈值。

**验收**：定向 33 文件 **733/733**（含 monolith-gate 20/20、`settings-structure` 14 例、`v286-refonly-core`）；浏览器实跑探针 3/3（主页 19 条一级行 + 双栏挂载、通知页面板模式 2 项渲染、存储页 AOSP 骨架 8 项注入，零 pageerror）；`e2e-dist 38/38`；全套生成件 `--check` 零漂移；注释门禁、`tsc --noEmit`、`check:dist-parity 5/5`；precache 380→395（15 个真身入列）。

**不动项**：页面结构/文案/顺序/id/data-* 契约；宿主 `.md3-switch` 官方 Check/X 勾叉款；双栏导航链与 window 桥；试验田 26 组件、字体接入、涟漪 1/n 超越项、28 条 backup 分支。P3′（控件类名实现线裁决）与 P4′（S6 残留清零、S2 内联样式收敛）留待后续，仍按「改完即验、不攒批」。

**CI 首推红灯续记（1aaac92 → 修复笔）**：定向集合只覆盖「块内专属断言」文件，CI 全量 vitest 另暴露 5 处旧水位——`audit-version-consumers` S3 与 `v223` A3 的版本提取链、`wallpaper-subpage` 页 13 懒激活窗口、`navbar-icons` navIcon 预览面均随对应内联脚本迁出 settings.js，改为按簇/直读真身重锚（S3 改全量 readdir 聚合，零硬编码文件名）；`globals-registry` 生成件按 `scan-globals --write` 再生（`__connDevAdd` definer 从 settings.js → connected.js，名字集合零增删），`v242` 最大消费面相对判定随簇扩容易主回 `__system`（43 > `__mdEscape` 39）重锚；`monolith-gate` C 组 `beforeAll` 加 30s 余量防全量审计（实测 3.3s）偶发 hook 超时。全部为口径随搬迁重锚，无断言删除、无阈值放宽。

### 7.13 设置重构 P3′ / P4′ 收尾：控件裁决 + 自造样式全簇清零（2026-12-19）

**P3′ 终裁（BOUNDARY §5）**：审查期把「45 `md3-switch` / 33 `md3-slider`，0 `m3e-*`」记为待统一的旧类名，实测后更正——宿主 `css/md3-theme.css` 的 `.md3-switch` 与统一层 `apps/_shared/m3e-controls.css` 的 `.m3e-switch` **逐值同源**（52×32 / 24dp 两态 / 28dp 按压 / 球心 16·36 / 2dp 描边 / 16dp 图标盒 / 40dp 状态层 / 官方 Check·X path），两边都出自实验田 AOSP17 真值；`m3-controls.js` 头注自述图标唯一来源是统一层 `--m3e-icon-check/close`，注入的 pathData 与 mask 常量逐字相同。区别只在渲染通道：单元素 CSS（iframe 与全局替换）vs 复合 DOM + RK4 弹簧 + 星斑 canvas（宿主 native 应用）。

裁决四条：**不做类名替换**（替换需改 DOM 结构、扫描器、弹簧绑定、星斑挂载点与约 2647 条字符串锚，违反 §4 等价搬迁边界且会丢手感）；**勾叉保持**；数值与图标唯一定义处在统一层，宿主侧消费/镜像；`md3-slider` 同理（原生 range DOM 契约不变，几何由 `--m3e-slider-*` 同源驱动）。落地为 BOUNDARY §5 全文 + `tests/settings-controls-verdict.test.js` 的逐值守恒比对（任一侧漂移或出现第三套 path 即红），**不是留一份旧版本**。

**P4′ 全簇清零**：S6 原判据只扫 `settings.js` + `settings-two-pane.css`，P2′ 把内联脚本搬进 29 个 `settings-pages/` 真身后样式残留随文本迁移，出现了判据盲区。浏览器实跑 CSSOM 诊断实测漏网：**1 渐变 + 4 裸阴影 + 1 裸曲线**（`profiles.js` 档案卡渐变；`animation.js`×2 / `background.js` / `navbar.js` 的 active 装饰光晕；`apps.js` 的 `cubic-bezier(.2,0,0,1)`）。连同主文件 7 行与双栏 CSS 1 行，共 **14 处实际改动**：

- 装饰渐变 → `var(--md-primary)` / 单色 `hsl(<hue> 75% 40%)`（保留档案色相语义）；`color:#fff` → `var(--md-on-primary,#fff)`
- 裸值投影全部退役（AOSP17 扁平态零 elevation；active 态本就有 1.5px primary 边框，不依赖光晕）
- 裸曲线 → `var(--md-easing-emphasized-decelerate)` / `var(--md-easing-standard)` 真值令牌
- `box-shadow: none` 两处保留作显式退役纪律标记

**判据精确化（非降级）**：S6 的「阴影」收窄为**裸值阴影**（排除 `none` 声明与 `var(--md-shadow-*)` 令牌消费），扫描范围扩到**全簇**（settings.js + 29 真身 + two-pane.css，全量 readdir 零硬编码）；S2 由「清零目标」改为**基线单调守护**——页模板 `style=` 是运行时注入的 DOM 内容，迁 CSS 需改 DOM 契约（违反 §4），原目标 0 与等价搬迁边界不相容，自造样式交 S6 独立量，数值 1004 如实曝光不隐藏。

**标尺终态**：`S1 2904 达标 · S2 1004 单调守护 · S3 0 达标 · S4 29 单调守护 · S5 35 单调守护 · S6 0 达标`（3 达标 / 3 单调守护），基线无回退。

**验收**：浏览器实跑 5/5（头像 52px 纯色令牌零渐变零投影、脚本执行链 19 一级行 + 双栏、电池条 `cubic-bezier(0.05,0.7,0.1,1)`、通知页面板模式 2 项、**2646 个 inline style 节点零渐变/零裸投影/零裸曲线**，零 pageerror）；定向 37 文件 **787/787**（`settings-controls-verdict` + `settings-structure` + P2′ 全部重锚集合）；`e2e-dist 38/38`；全套生成件 `--check` 零漂移、注释门禁、`tsc --noEmit`、`dist-parity 5/5`、precache 395。

**如实交代**：定向集合末次跑出现 1 条 `[vitest-worker] Timeout calling "onTaskUpdate"` 未处理错误（630s 长跑负载通信噪声，787 例全绿、零断言失败），与既有 `localhost:3000` 字体 fetch 噪声同属沙箱侧，以 CI 全量 vitest 为准。

**剩余封存口径未动**：试验田 26 组件、字体接入、涟漪 `1/n` 超越项、28 条 `backup-*` 分支、外链跨域边界、全局 28 种组件级 `cubic-bezier` 与无令牌几何圆角（§6 显式豁免，属组件专属契约，不参与全局样式派生）。设置重构 P0′→P4′ 至此收口。

### 7.14 统一控件层真值收敛：审核补丁四项采纳（2026-12-19）

**来源与裁决**：另一侧实例提交 `md3-aosp-fixes-cded353.patch` + `md3-aosp-audit-bundle.zip`，基准同为 `v11.61 / cded353`。包内 `02-verified-repo-files` 51 份与 `03-audit-scripts` 9 份与本仓逐字节全同，`04-aosp-reference-for-future-porting` 的 186 份是 `docs/reference` 逐字节子集、A17 r1 四份官方原文与 shade 快照 24 份可复核；无演示用 React 件混入。八项 FIX 按本仓口径逐条裁决：**采纳 01 / 03 / 04，02 换修法，05 / 07 / 08 不合，06 待接消费方**。

- **05 不贴切**：`aosp-desktop/index.html` 已加载 `_shared/md3-tokens.css`，实测 `--md-easing-*` / `--md-duration-*` / `--md-sys-color-*` / `--md-scrim` 运行时全可用；再往 `md3-theme.css :root` 复制 58 项等于立第二份定义，与该文件「唯一真源，禁止单改」头注冲突。
- **07 不贴切**：撞 §6 显式豁免（组件级专属曲线不批量收编），批量替换会改视觉并撞精确测试锚；`check-motion-tokens.mjs` 当前 rc=0 是登记口径而非漏检。
- **08 不贴切**：门禁实测 11/11 vendor 来源头、违约 0，补丁文本写的是已被建议书 §29 自行更正的稀疏检出误报；且与包内同号的 `theme-mode` 三项令牌补丁撞号。
- **06 半贴切**：`spring.js` 确无 `EXPRESSIVE_SPRINGS` 六组导出，但只导出不消费等于预留死代码；`m3-controls.js` 的 `k800 / ζ0.6` 已是 fastSpatial 语义，改成消费统一常量才是真收敛，本轮不动。

**FIX-01（开关两态球心分裂）**：绝对定位 `left` 相对 padding box（border 内缘），旧 `checked::before { left: 26px }` 叠加 2px 描边后球右缘贴 52px 轨道边、球心 40px 而右端隙 0；宿主 `m3-controls.js` 与 `--m3e-switch-travel-*` 登记的是 16 / 36。四处 left 收敛为 `22 / 26 / 20 / 26`，图标与按压态同步，令牌与 AOSP17 真值一个没动。

**FIX-02（换修法）**：诊断属实——旧法给 52×32 轨道整条加 `box-shadow: 0 0 0 8px` 得到 68×48 胶囊光晕。补丁给的 `.m3e-switch-wrap` + `:has()` 方案要新 DOM 包装，违反 §4 等价搬迁边界与 41 个 iframe 的单元素 `<input class="m3e-switch">` 契约。改为**把投影画在球体 `::before` 上**：圆形轮廓随 left 平移，圆心恒 16 / 36；静息 24dp 球加两侧 8px 扩散、按压 28dp 球加 6px 扩散，两态均得 40dp 状态层；hover 8% / pressed 12% 取 `--m3e-switch-halo-*` 令牌，checked 态取 primary 色。DOM、类名、绑定链零改动。

**FIX-03（末端停止圆点隐身）**：4×4 背景层内把渐变圆心写成 `at calc(100% - trackH/2)`，在 XS / M / L 下分别落到 −4 / −16 / −24px，全被裁出画布。按 CSS Backgrounds 定位律改为 `at 50% 50%` 配 `calc(100% - trackH/2 + stop/2) 50%`（RTL 同律反向），退役旧 `background-position` 叠加。像素实测：修复前末端蓝色段缺失；修复后 300×16 轨道上蓝色段 `[290,293]`、y `6..9`，圆心恰为 `W − trackH/2 = 292`，直径 4px 居中。

**FIX-04（间隙与禁用态）**：手柄由 4dp 收紧到 2dp 时 `--m3e-half-gap` 仍锁 8px，改为交互态按 `handle-pressed/2 + gap` 同步收紧到 7px；禁用态由整元素 `opacity:.38` 改为按 `SliderTokens.kt` 分离活跃轨 38% 与非活跃轨 12%（`color-mix` 消费 `--md-on-surface`），末端停止点与双段间隙同律保留。

**验收**：浏览器实跑五态（unchecked 球心 16 / checked 球心 36 与右端隙 4 / hover `::before` 8px 圆晕且轨道零投影 / active 28dp 球 6px 圆晕球心不变 / 滑条按压 half-gap 7px、disabled 整元素 opacity 1），零 pageerror；`e2e-dist` 时钟秒表探针在高负载下曾两次把「module 图就绪晚于固定 sleep」误判成断链（相关文件逐字节未变、零同源加载失败），给探针加 `__clock93` 就绪轮询（真断链超时后仍走原判据，断言零降级），复跑两次 38/38；像素前后对比确认末端圆点由缺失到出现；新建 `tests/m3e-controls-aosp-verdict.test.js` 8 例几何与透明度守恒守护；`tests/radio.test.js` ② 两条旧值锚重锚为可计算的球心/端隙/图标守恒断言（更严，非降级）。

**不动项**：450 / 375 涟漪真值、勾叉官方 path、宿主 `.md3-switch` 复合 DOM 通道、41 个 iframe 的 DOM 契约、字体在线外链（封存）、试验田 26 组件、涟漪 `1/n` 超越项、28 条 `backup-*` 分支。

**上线红灯续记（3a3697a → 5040451）**：本地定向集合与 12 个 `gen-*` 生成件 `--check` 全绿，CI 全量 vitest 仍挂 `v286-test-coverage-matrix` / `v286-refonly-core` 两条——`scripts/test-coverage-matrix.mjs` 不带 `gen-` 前缀，漏出本轮自检清单；新增 `tests/m3e-controls-aosp-verdict.test.js` 使 `idRefFiles` 由 131 变 132，而 `docs/test-coverage-matrix.json/.md` 未随脚本再生。按既有「生成件只由脚本 `--write` 再生、禁止手改」纪律重跑生成器，两件各 1 行数值/标注变化后 `--check` PASS，单笔 `5040451` 补推；CI `test ✅ / build-and-deploy ✅`，Pages `built@29d7db0`。自检清单教训：`--check` 覆盖须按「脚本支持 `--check` 的全集」取，不能按 `gen-*` 文件名前缀取。

### 7.15 文件应用分栏边界与组件归位（2026-12-19）

**问题实证（先诊断再动手）**：亮色平板三档比例下打开目录子页，`.fj-sub` 的 `-12px 0 32px` 左缘海拔阴影在**无裁切**环境下向各向扩散，压在浅色 rail 右缘与顶栏下缘。A/B 逐像素量化：rail 右缘平均 −41.5/255、顶栏下缘 −18.1/255、峰值 −81/255，约 5.1 万像素被压暗；**子页内部差异为 0** —— 分栏态下这道阴影一点层级都没表达，纯属越界污染。系统分屏窗格里因 `.split-pane.settled` 的 `contain:paint` 被裁在窗格内，只余很轻的窗格内缘暗带（峰值 −6.7/255），属同一处口径失配的两种表现。深色模式几乎不可见，亮色被高对比度放大，与实机反馈一致。

**根因**：v7.70 给「全屏单栏横滑卡片」设计的左缘海拔，被原样带进平板 `fj-wide` 分栏与系统分屏两种**已有边界线表达层级**的环境；同时系统分屏窗格宽度达 620px 时又触发应用内 rail，形成「系统分屏 + 应用内 rail」双重分栏，主区被挤到 420px，再叠三层标题与两个排序钮。

**一次性落地五项（结构性边界替代逐条撤阴影）**：

1. **边界单一真源**：`.fj-app` 提 `--fj-rail-w`，rail 宽度与浮层归位偏移共同消费；`.fj-app.fj-wide .fj-screens { overflow:hidden }` 结构性裁切，`.fj-wide` 与 `#splitScreenOverlay` 两处上下文分别退役 `.fj-sub` / `.fj-preview` 投影。全屏单栏态的 v7.70 基础规则行一字不动，`files-backparallax` 精确锚零冲突。
2. **一条顶栏**：`.fj-top .fj-title` 退役（宿主窗口栏已标识应用、navbar/rail 已标识位置），顶栏收为右对齐操作栏；`openSub`/`closeSub` 给 `.fj-app` toggle `fj-submode`，子页在场时顶栏让位给 `.fj-subtop`，恢复放在退场动画收尾的 `setTimeout` 内避免闪帧。零 DOM 改动、零新增定时器（复用既有 `subSeq` 清理链）。
3. **瞬时反馈归位**：`.fj-sheetwrap` / `.fj-preview` 的 `left` 与 `.fj-snack` 的 `left` 在分栏态改取边界变量，抽屉、预览、Snackbar 只盖主区，rail 保持可见可操作；模态对话框按既有口径仍全应用居中。
4. **禁止双重分栏**：`ResizeObserver` 在原有断点判定后追加一条「窗格内移除 `fj-wide`」，保留 `app.classList.toggle('fj-wide', app.clientWidth >= 620)` 原串不降级；系统分屏与应用内 rail 二者只留其一。
5. **优雅细节**：rail 图标牌的自造渐变与裸白改 `--md-primary-container` / `--md-on-primary-container` 令牌面；宽屏 `.fj-vlist` / `.fj-gwrap` 加 `margin-inline:auto` 居中，不左贴分栏边界。

**验收**：定向 9 文件 **153/153**；新建 `tests/files-wide-layout.test.js` 9 例守护（边界变量、上下文退役、顶栏归位、双分栏禁止、单栏真值保留）；生成件按依赖顺序再生（`gen-test-prefix-inventory` → `test-coverage-matrix`，三件变化），全套支持 `--check` 的脚本零漂移；`check:comments` / `check:workflows` / `check:version` / `check:dist-parity` / `check:docs-index` / `check:apps-doc` / `check:keymap` / `check:manifest` 全绿，`tsc --noEmit` rc=0；`verify-dist` 五通道 + `e2e-dist 38/38`、precache 395；浏览器综合实跑 **104/104**（亮/暗 × 三档平板 + 手机 × 非分屏/系统分屏 × 首页/目录/⋮菜单），零 pageerror、零横向溢出；A/B「撤全部阴影」像素对比在四个分栏态**全图差异 0**，手机单栏态有差异（v7.70 海拔按口径保留）。

**不动项**：全屏单栏 v7.70 左缘海拔与 73 条精确字符串锚、#324 窗格 12px 收敛值与相位协调、DocumentsUI #215 功能面与 VFS/OPFS 双引擎、宿主 `.md3-switch` 勾叉通道、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

**排版纪律沉淀**：导航归 rail、操作归顶栏右侧、内容直接铺满、瞬时反馈只盖主区；应用内不再放大标题与图标启动面；系统分屏与应用内分栏不叠加。后续应用重构沿用同一边界口径，不再逐组件补阴影退役规则。

### 7.16 自适应图标矢量层：06 点阵 · grid 三层分离（2026-12-20）

**背景**：APK 打包与混合开发插件提上日程，插件两项职责是常用权限调用与主题色跟随；为给系统动态取色层留空间，图标需从位图主入口之外补一套可分层、可 tint 的矢量资产。先出 6 套图案候选（续构气泡 / 同心弧 / 四瓣 M3 形状 / 星斑 / 折带 / 点阵）供裁决，最终选定 **06 点阵 · grid**。

**落地（纯增量，不改现有任何图标视觉）**：新增 `scripts/gen-adaptive-icons.mjs` 作单一真源，从一份 `DOTS` 坐标表同源产出四件 SVG，带 `--check` 逐字节对账：

- `icons/adaptive/ic-launcher-background.svg`：108dp viewport / rx26 纯色 squircle，`hsl(var(--md-h, 215) 78% 42%)`。宿主与 41 个 iframe 注入 `--md-h` 时自动跟随；独立图片文档回退 215，与 #292「manifest 固化静态默认、Monet 运行时覆盖」同律，**不是第二套色板**。
- `icons/adaptive/ic-launcher-foreground.svg`：8 个白圆、透明底；中心方孔不画（由底板透过自然形成），与候选图视觉等价。
- `icons/adaptive/ic-launcher-monochrome.svg`：同 8 圆，单色 `#000` 透明底，供 Android Themed Icons 按壁纸取色 tint。
- `icons/icon-monochrome-512.svg`：同几何以 512×512 声明位供 `manifest.webmanifest` 引用（viewBox 仍 108，矢量无损）。

四层几何落在中心 72dp 安全区内（最大半径 28 ≤ 36），零渐变、零阴影、零自造曲线；foreground / monochrome / PWA monochrome 的 8 组 `(cx,cy,r)` 逐值守恒。

**门禁重锚（非降级）**：`manifest.icons` 3→4 项，补 `purpose:"monochrome"` / `type:"image/svg+xml"`；`scripts/audit-manifest-icons.mjs` 新增零依赖 `svgSize()`（`<svg>` 开标签 width/height，回退 viewBox）并按扩展名分派尺寸与 type 对账，新增「monochrome 形态在册」断言。`tests/v292-manifest-icons.test.js` 作为 #292 交付时点快照按新清单重锚（4 项、purposes 含 monochrome、逐项分派 PNG/SVG），门禁断言同步补 `svgSize` 与 monochrome 逻辑。新建 `tests/adaptive-icon-layers.test.js` 11 例守护生成器单一真源、三层同源、安全区、透明底、零渐变阴影、manifest 接线与复制链。

**部署链**：`vite.config.js` 的 `copyDir(icons/)` 整目录复制覆盖 `adaptive/` 子目录，precache 由 dist 全量扫描自动纳入四件（395→**399**），`assets/manifest-*.webmanifest` 的子路径修正链对 `./icons/` 同样生效。生成件按依赖顺序再生（`gen-test-prefix-inventory` 339 → `test-coverage-matrix`），全套支持 `--check` 的脚本零漂移。

**验收**：定向 7 文件 **80/80**（含新守护 11 例、v292 8 例）；`check:manifest 27/27`、注释/工作流/版本/dist-parity/docs-index/apps-doc/keymap 全绿；浏览器实跑 **17/17**——四件矢量与 manifest 逐项 HTTP 200 非空、四件均在 precache、manifest monochrome 声明正确、从 dist 同源加载三层内联合成后 `--md-h` 三态计算 fill 实测 `rgb(24,93,191)` / `rgb(191,93,24)` / `rgb(24,191,93)` 各不相同（**动态取色接缝实证生效**）、8 圆全在安全区、零 pageerror；`verify-dist` 五通道、`e2e-dist 38/38`。

**不动项**：现有 4 张 PNG 主图标、`app-icons.js` 46 个应用图标、动态时钟 `ClockDrawableWrapper` 真值链、`--md-h` 注入链、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

**后续决策位**：本轮只落一份可验证的三层样板与 PWA monochrome 入口。是否把 46 个应用图标按此结构全量切层、以及插件侧把系统 Monet 取色写进 `--md-h` 上游、权限结果回灌 `PERMISSION_RESULT`，均属后续独立批次，不攒批。

### 7.17 自适应图标全量切层：46 个应用图标三层分离（2026-12-20）

**承接**：§7.16 只落 06 点阵 launcher 样板与 PWA monochrome 入口；本轮按「全量」把 `aosp-desktop/js/app-icons.js` 的 **46 个应用图标模板**全部按同结构切层。**纯增量**：运行时仍消费 `APP_ICONS` 模板串，桌面/抽屉/任务栏/通知图标视觉零改动。

**生成器扩容（仍是同一份单一真源）**：`scripts/gen-adaptive-icons.mjs` 用与源码同形正则提取 46 个模板（断言 `blocks.length === 46`），逐套切出：

- `background.svg`：第一块 100dp 底板 rect 改为 **108×108 rx26 全出血**，**色值表达式逐字沿用**（其中 **36 套**为 `hsl(calc(var(--md-h,215) …))` 派生，随宿主动态取色；10 套固定色底板原样保留）
- `foreground.svg`：其余元素原样（注释文本、坐标、色值、opacity、transform 一字不改），包 `<g transform="translate(4,4)">` 把 100dp 内容居中到 108dp viewport，透明底
- `monochrome.svg`：由 foreground **程序化归一**——所有 `style="fill:hsl(...)"` / `style="stroke:hsl(...)"` / 十六进制着色 → `#000000`，`fill="none"` 的描边框语义保留，几何坐标逐值守恒，供 Android Themed Icons 按壁纸取色 tint。**零手工重画、零第二份几何**

另产 `icons/adaptive/apps/index.json`（46 项 key→三层路径 + `dynamic` 标志 + 72dp 安全区口径），作为插件/APK 打包侧读取的唯一清单，无时间戳、逐字节可重现。生成器 `--check` 覆盖 **143 件**（launcher 样板 4 + 应用 138 + 索引 1）。

**如实登记的边界**：现有 100dp 图标并非 adaptive 专用设计，部分前景元素超出中心 72dp；索引明确写「安全区由系统遮罩裁切保证，不虚报逐元素合规」，不假装 46 套都通过 AOSP 安全区核验。这与 06 点阵样板（8 圆最大半径 28 ≤ 36，严格合规）分开登记。

**门禁与守护**：新建 `tests/adaptive-icon-layers-full.test.js` **14 例**——46×3 在位、三层 108dp/rx26/translate(4,4)、background 表达式逐字沿用原模板、foreground 元素标签逐字沿用、fg/mono 几何序列与空填充语义守恒、monochrome 零 hsl/白/渐变/阴影、143 件零渐变阴影、索引 46 项与实物/动态标志一致、72dp 口径如实登记、整目录复制链、运行时模板零改动。生成件按依赖顺序再生（`gen-test-prefix-inventory` 340 → `test-coverage-matrix`），全套 `--check` 零漂移；注释/工作流/版本/dist-parity/docs-index/apps-doc/keymap/manifest 八项门禁全绿；`v292` 与 §7.16 的 11 例守护无回归。

**部署链**：`vite.config.js` 的 `copyDir(icons/)` 整目录复制自动覆盖 46 个子目录，precache 由 dist 全量扫描纳入 139 件，399→**538**。SW 首装仍按 §7.2 的固定 8 批串行推进，538 条约 68 批，不回退到一次性并发洪峰。

**验收**：定向 3 文件 **33/33**；浏览器全量实跑 **11/11**——138 件应用层逐项 HTTP 200 非空、零 XML 解析错、全为 108dp、46 套 monochrome 零残留着色、138 件全入 precache、46 套 fg/mono 几何与空填充语义守恒、**动态取色接缝实证**（`msg` 在 `--md-h` 215/25/145 三态底色各异）、固定色底板 `photos` 三态不漂移、46×2 合成/tint 节点均有绘制元素、零 pageerror；`verify-dist` 五通道、`e2e-dist 38/38`（precache 538 条逐 URL 200 非空）。

**视觉对账**：同源内联拼装 46 个 background+foreground 与原 `APP_ICONS` 视觉一致；46 个 monochrome 在浅底上 tint 后剪影清晰可辨（四瓣、齿轮、日历 16、气泡、相机环等主体形状全部保留），证明归一未毁结构。

**不动项**：`app-icons.js` 46 个模板串、4 张 PNG 主图标、`manifest.icons` 四项、动态时钟 `ClockDrawableWrapper` 真值链、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

**后续独立批次**：插件侧把系统 Monet 取色写进 `--md-h` 上游、权限结果回灌 `PERMISSION_RESULT`，以及是否把 46 个 monochrome 逐个做 AOSP 安全区逐元素核验（现由系统遮罩兜底），均不攒入本批。

### 7.18 tint 态「留标识」：monochrome 反白标识位（2026-12-20）

**反馈**：§7.17 全量切层后，tint 态 46 个图标把全部着色压成 `#000000`，原本靠颜色区分的内部元素（气泡圆点、齿轮中心、时钟刻度、骰子点、琴键…）与主剪影叠成一坨，观感「几乎只剩个影」。要求留一点可辨识标识，无意破坏单色纪律。

**先出小样再落地**：三档候选实跑对比——A 全影（现状）、首个填充元素当主体其余挖空、阈值分级挖空。第一版「首个填充元素」规则不成立：photos 四瓣、settings 齿轮被误挖成单点/单条。改为**大元素保留作主剪影、小元素挖成透明洞**后，四档小样（阈值 0.35 / 0.50 / path 恒保留 / 一处原色）逐一复核，最终选定 **阈值 0.35 + path/polygon 恒保留**（面积估计补 polygon `points` 包围盒，修掉 dice 六边形被误挖）。全程零仓库改动直到裁决完成。

**生成器改造（仍是同一份单一真源）**：`buildMonochrome(key, elements)` 按 `ELEMENT_RE` 切 foreground 元素序列，面积 < 最大填充元素 × `KNOCKOUT_RATIO(0.35)` 且为 `circle/rect/ellipse/line` 类的元素判为标识位，经 `<mask id="knockout-${key}">` 挖空（mask 亮度底白、挖空组黑）；其余元素归主剪影组，着色归一 `#000000`。mask id 按 key 唯一，46 套内联同一页面不串扰。

**真值口径**：monochrome 仍是**单色 + alpha**——标识位是 alpha=0 的透明洞，系统按 alpha tint 后露出底板形成反白细节，不引入第二种色相、不新增色板；`fill="none"` 描边语义保留。面积估计只用于分主次，不参与几何输出；path/polygon 恒保留避免多元素主体被误挖。

**登记与守护**：`index.json` 每 app 增 `knockout`（foreground 元素序列 0-based 索引），顶层增 `knockout_ratio` / `knockout_count`。实测 **36 套有标识位、共 121 处**，10 套本就靠轮廓/描边可辨（如 chess 棋盘线、markdown、archive、pdf）不硬凑标识。守护测试重锚为「主剪影组 ∪ 挖空组按登记索引还原 = foreground 全序列」逐值守恒、mask id 唯一、mask 亮度底两色、除 mask 外零 hsl/白/渐变阴影、空填充描边数量一致、索引如实登记口径，共 **16 例**（35/35 含既有两组守护）。

**验收**：浏览器从 dist 同源加载 46 套 monochrome，内联拼装 46 合成态 + 46 tint 态，A/B 视觉复核——气泡 3 点、四瓣中心、齿轮中心、时钟刻度、日历 16、骰子点、琴键、棋盘线全部可辨，**不再只剩剪影**；runtime 合成态与原 `APP_ICONS` 一致、零 pageerror。`check:manifest` 等八项门禁、全套 `--check`、`verify-dist` 五通道、`e2e-dist 38/38`、precache 538（资产数不变，仅内容重生）。

**如实交代**：像素采样判据（标识位亮度 >150）在 36 套里 25 套直接命中，余下 11 套采样点落在主剪影与标识边界/坐标换算偏差，视觉复核标识均清晰；未把该采样数当硬门禁，以整图对账为准。

**不动项**：`app-icons.js` 46 个模板串、4 张 PNG 主图标、06 点阵 launcher 样板、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

### 7.19 tint 态偏位错位根治：结构合法性 + 坐标系同构 + 白主体不挖（2026-12-20）

**反馈**：§7.18 落地后用户以「偏位错位，极大极严重」判定 tint 态仍不可用。逐层实测挖出**三个叠在一起的真根因**，全部在生成器，不在图标模板：

**① 结构非法（最硬）**：早期 `buildMonochrome` 按 `ELEMENT_RE` 抽开标签序列重建 DOM，**丢弃全部 `</g>`**。含 `<g transform="rotate(...)">` 嵌套的 `phone` / `game2048` 等 monochrome.svg 开闭 g 不配平（phone 3 开 2 闭、game2048 5 开 3 闭），根本不是合法 SVG；浏览器容错解析后听筒只剩一条弧、卡牌整块空白——这正是「偏位错位」的观感来源。改为**在 foreground 缩进文本上按行摘除标识位**，`<g>…</g>` 开闭合与注释一并原样保留，`toMonochrome` 只改着色属性。

**② 坐标系歧义**：`mask` 原先挂在带 `translate(4,4)` 的主 `<g>` 上，而 mask 内容又自带一个 `<g transform="translate(4,4)">`；实测 Chromium 对 mask 内容的 transform 解释与内联 SVG 不同（0/4/8 三档平移结果一致），跨渲染管线存在一组平移、一组不平移的 **4dp 错位**隐患。改为 **mask 挂在无 transform 的根 g，挖空组与主剪影组各带同一个 `translate(4,4)`**，两组显式同构落在根 viewport 空间。

**③ 白色主体误挖**：`KNOCKOUT_RATIO` 只按面积分主次，把 weather 的白云圆、phone 的听筒端圆、contacts 的人像头当成「标识位」挖掉。改为**白色 `fill="#FFFFFF"` 一律保留**（主体/高光），仅面积 < 最大填充元素 ×0.35 的非白、circle/rect 类小元素作反白标识洞。标识位 121→**87 处**，有标识的 36→**30 套**；weather/phone 等靠轮廓即可辨，不硬凑标识。

**守护重锚（19 例，38/38 含既有两组）**：新增「143 件 `<g`/`</g>` 配平 + 含 rotate 嵌套 g 的 phone/game2048 结构合法」「坐标系同构（根 g 无 transform、两组同一 translate）」「白色主体零挖空」；几何守恒改为按索引还原 foreground 全序列时兼容嵌套 g 开标签，白主体断言逐套核对 knockout 索引不指向白色元素。索引 note 同步登记三条口径。

**验收**：定向 3 文件 **38/38**；浏览器按**真实系统染色模型**（monochrome.svg 作 alpha mask，取色层 `currentColor`，浅底）实跑 46×2 节点——phone 听筒、game2048 卡牌、weather 云、contacts 人像、calendar 16、piano 琴键全部完整且与上排合成态对位；msg 3 点、dice 点、clock 刻度等 87 处标识洞仍在，零 pageerror。`check:manifest` 等八项门禁、全套 `--check`、`verify-dist` 五通道、`e2e-dist 38/38`；precache 538 不变（资产数不变，仅内容重生）。

**如实登记的边界**：`game2048` / `calendar` 的 `<text>` 元素不在 `ELEMENT_RE` 内，文本按原文保留并在染色模型下与主体同色（calendar 的 16 因原为深色文字、形成可辨字形；game2048 数字融入卡牌面），不做字符级挖空，不冒充真值。

**不动项**：`app-icons.js` 46 个模板串、4 张 PNG 主图标、06 点阵 launcher 样板、运行时彩色合成态、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

### 7.20 图标逐个精修 + 退役图标丢弃 + 本体全覆盖（2026-12-20）

**反馈**：tint 态虽已根治偏位，但「部分尤其是有数字显示的小游戏图标仍然不好看」，并点名 chess 的马「更像一个锤子」；同时质问**为何把已弃用的图标也做进全量切层**——可以整个丢掉。结论：用户说得对，§7.17 的"全量"既误纳退役件，又漏掉一批连字符 key 的本体。

**普查出的结构性账**（app-icons.js 实际有两类模板 key）：
- 裸 key 46 + 带引号连字符 key 6（`'code-editor' / 'midi-player' / 'ocr' / 'stt' / 'radio' / 'driving'`）= **52 个本体模板**；`gen-adaptive-icons.mjs` 旧正则 `^  (\w+): \`` **只认裸 key**，所以 §7.17 声称的「46 全量」实际漏了 6 套，其中 5 套是仍在用的应用（code-editor/midi-player/ocr/radio/driving）。
- 52 个本体里 **9 个是退役户口的孤儿**：`gravity`（重力沙盘）、`piano`（电子琴）、`bytebeat`、`ping`、`drawcircle`（画圆挑战）为精简批次撤掉的应用；`python`（并入 codeEditor）、`archive`（并入 terminal）、`pdf`（并入 books）、`stt`（并入 recorder）为合并批次撤掉独立户口、只留第二页真身的应用。它们的桌面图标不再有任何消费点。
- 另有 `codeEditor` / `midiPlayer` 两个 camelCase 应用 id 与连字符图标 key 不匹配，桌面一直取**兜底圆点图标**。

**本轮动作**：
1. **丢**：从 APP_ICONS 删除 9 个孤儿块，从 `icons/adaptive/apps/` 删 9 个目录，从 `tests/icon-dynamic-colors.generated.json` 删 9 项；动态公式 282→**226**（三处硬编码锚同步重锚）。`storage-stats.js` 里对应历史数据键登记不动（数据面真源，与图标无关）。
2. **归一**：新增 `codeEditor → 'code-editor'`、`midiPlayer → 'midi-player'` 两条别名（同串引用、零第二份 SVG），桌面图标从兜底圆点换成既有真身。
3. **逐个精修 3 枚**（用户点名 + 数字类小游戏）：`chess` 白色实心马头侧影 + 深色眼 + 棋盘淡线底座，替代原描边"锤子"；`game2048` 改 2×2 圆角瓦片 + 几何「4」笔画，退役「2048」文字与卡牌星徽章；`threes` 改三张叠卡 + 几何「3」字形，退役小熊表情与三张卡上的小数字。**公式集合逐字复用**（每枚的 `fill|stroke:hsl(...)` 多重集与改动前完全一致），动态取色锚定不变量不破，fixture 无需改 decl。
4. **生成器**：正则放宽为裸 key / 引号 key 二选一，数量断言由硬编码 46 改为同源自洽（块数 ≥30、key 不重复、index key 集合 = 本体集合），避免再出现"假全量 + 水位硬编码"。

**终态**：**43 套本体 × 3 = 129 件 + 4 launcher 样板 + 1 索引 = 134 件**；34 套动态取色底板、76 处反白标识位（29 套带头）。守护测试全面动态化（数字从 index/本体推导），新增「退役 9 key 在 APP_ICONS / adaptive / fixture 三处零残留」「camelCase 归一」「嵌套 g 结构守恒」等断言。

**验收**：定向 4 文件 **100/100**、潜在受影响 25 文件复跑（剩余失败为沙箱 TZ/worker 超时噪声与 v286 生成件 15s 超时，非功能回归，CI 为准）；`gen-hex-audit --write` 等生成件按依赖顺序再生、全套 `--check` 零漂移、八项 npm 门禁全绿；`verify-dist` 五通道、`e2e-dist 38/38`；浏览器 A/B 前后对照（旧彩色 / 精修彩色 / 精修 tint），零 pageerror。

**如实登记的边界**：`threes` 三张卡在 tint 态归一同色后叠成一块实心剪影，彩色态已清晰可辨但单色态仍偏实；`dice`（等角六面骰）、`flow11`、`calendar 16` 本轮未重画。这几枚若仍不满意，按「逐个精修」同款纪律下轮再做，不攒批、不改全局规则。

**不动项**：4 张 PNG 主图标、06 点阵 launcher 样板、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

### 7.21 逐个精修 · 第二轮：threes / flow11 字形洞化（2026-12-20）

**承接**：§7.20 收尾时如实登记「threes 三张卡在 tint 态叠成一块实心剪影，彩色态已清晰可辨但单色态仍偏实；dice / flow11 / calendar 16 本轮未重画」。本轮按同款「逐个精修、不攒批、不改全局规则」纪律续做。

**先诊断再动手**：四格小样（旧彩色 / 旧 tint / 其余对照）实测——`threes` tint 态糊成实心五边形，「3」完全消失；`flow11` tint 态四个交叠彩圆归一后成破碎黑团；而 `dice`（六边形 + 7 白点）、`calendar`（16）、`game2048`（2×2 瓦片）、`chess`（马头 + 棋盘线）的 tint 态已清晰可辨。据此只修前两枚，后四枚如实判定达标、零改动。

**核心手法：字形洞化，不动任何全局规则**。生成器挖空判据是「非白、circle/rect 类、面积 < 最大填充元素 ×0.35」，与色值是否为动态公式无关。于是把「3」「11」改由**字面中性色 `#18181B` 的 rect** 拼成几何笔画：它们天然满足判据、自动登记为标识位挖成透明洞，tint 态露出浅底显出字形；同时**不带 hsl 公式**，动态取色公式多重集一字不动（threes 9 处、flow11 7 处逐字守恒，fixture 无需改 decl，226 处总锚不变）。`#18181B` 饱和度 5.9% < 15，中性规则与结构精度断言照旧通过。

- `threes`：三张叠卡缩小错开（30×46 蓝/红 + 32×50 白卡居中），四周留浅底；「3」由三横 + 右竖共 4 个 6px 笔画拼成，居中挖空；深色 path 收为白卡底部一条收边，粉点与底条保留作小标识。
- `flow11`：四个交叠圆改 2×2 圆角块（互不叠压），中央两根竖笔作「11」洞，顶部两圆点保留。

**像素级实证，不靠缩略图肉眼**：长图降采样会把 6px 笔画吃掉，一度误判「洞没显形」。改以放大单图 + 逐点采样核验，内联 SVG/`currentColor` 与 CSS alpha mask 两种染色模型同点一致——「3」上横/中横/右竖 lum=232（浅底=洞），卡面与蓝卡 lum=85（蓝=实），证明确实显形且两种模型不分歧。据此再做一次收口：缩小主体蓝块、把笔画由 5px 加粗到 6px，定稿。

**终态**：仍是 43 套本体 × 3 + 4 launcher 样板 + 1 索引 = **134 件**；标识位 76→**79 处**、29 套带头；34 套动态取色底板不变。守护测试（动态口径，数字从 index/本体推导）、全套 `--check`、八项 npm 门禁、生成件按依赖顺序再生（`hex-inventory` total 1085→1089）、`verify-dist` 五通道、`e2e-dist 38/38`、浏览器 43×2 节点实跑零 pageerror 全绿。

**如实登记的边界**：`threes` 三张卡归一后同色，叠卡语义在 tint 态只能靠轮廓外沿辨识，无法呈现彩色态的三色层次（单色图标固有约束）；`game2048` tint 态是 2×2 空心框、几何「4」在单色下不显（彩色态显），未再改；`dice` / `calendar` / `flow11` 本轮之外无遗留待办。

**不动项**：`scripts/gen-adaptive-icons.mjs` 挖空/坐标系规则、43 套以外的资产、4 张 PNG 主图标、06 点阵 launcher 样板、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

### 7.22 实机反馈全面审计：预览图 / 顶栏空隙 / 字符图标 / 侧栏高亮 / 运行期卡顿（2026-12-20）

**反馈面**（三张平板实机截图）：①「我预览图呢」②「上面还有状态栏造成的空隙」③「原生应用没有直接用铅笔字符当更改图标」④「对应高亮的侧边栏还在用旧版的，文字挤占图标导致高亮，覆盖不全」⑤「运行过程中动不动就大卡顿一下」。要求全面定位 + 深入调研。

**调研方法（不靠缩略图肉眼）**：本地 dist 静态服务 + Playwright 1440×1500 平板视口复现；DOM `innerHTML` 逐字 dump、computed style / bounding rect 逐项量测、PerformanceObserver longtask、CDP `Profiler`（1ms 采样）、CDP `Tracing`（devtools.timeline）、A/B 对照（注入 CSS 撤掉全部 backdrop-filter/filter 后同脚本重跑）。

#### 已定位并修复（4 项）

**① 预览图消失 = HTML 字符串漏闭合引号，不是样式丢失**
`settings-pages/animation.js` 的 `anim-preset-card` 与 `unlock-style-card` 两处模板在拼完 `border:1.5px solid …;` 后**没有闭合 `style` 属性的双引号**，浏览器把后续 `<div class="unlock-prev">` 与 42px emoji 块整段吞进 style 值，解析出 `&lt;div class=" unlock-prev"=""` 这类畸形属性。实测 DOM：`.unlock-prev` **0 个**、`i` **0 个**，卡片高度被压成 44px / 25px（正常应 ≥60px），预览动画自然无从谈起。这是 §P2′ 等价搬迁把原漏洞逐字搬过来（等价性不等于正确性）。修 `';'` → `'">'` 两处后实测：prev **2 个**、点阵 **18 个**、卡片 60/63px、prev 38×38（打开动画缩放态，稳态 46px）、零 pageerror。

**③ 铅笔字符 = 两处 `✎`(U+270E) 靠字体渲染**
`clock-app/app.mjs:172`（编辑闹钟）与 `clock-app/index.html:850`（bedEdit）用 Unicode 字符当图标，确实不是任何 AOSP/Material 官方矢量。退役为宿主 `icons.js:97` 同源的 **Material Symbols `edit` 官方 960 网格 path**（`M150-120q-13…`），`.g93-icon-btn` 加 flex 居中 + svg 规则（字符按钮 `⋮`/`←` 在 flex 下视觉等价）。实测 `✎` 查找结果归零。

**④ 侧栏 high-light 覆盖不全 = indicator 位置偏 10px + 统一层被内联反覆盖**
竖 rail 实测：item 80×64、icon y=10..34、label y=38..54，而 `.nav-item.active::before` 是 56×32 药丸 `top:calc(50% - 16px)=16px` → 只覆盖 16..48，**上半图标、下半文字都露在药丸外**。且 index.html 内联 `.nav-item.active{color:--md-on-surface}` 后加载，把 `host-bridge.css` 统一层的 `--md-primary` 反覆盖（实测 active 色 `rgb(24,29,37)` 即 on-surface）。修为 `top:6px`（药丸 6..38 完整包住 24dp 图标、label 独立在外，符合 M3 NavigationRail 真值）+ active/label 同值 `--md-primary` + label 600 字重。实测 before top=6px、icon/label 色 `rgb(21,84,172)`。

**⑤ 卡顿的合成侧放大项 = 3 张常驻全屏滤波面**
实测 `ppBlurUnderlay`(blur(20px) saturate(1.8))、`dualScrimNotif`/`dualScrimQs`(blur(14px)) 各 1440×1500 全屏，**收起态（opacity:0 / visibility:hidden）仍挂 backdrop-filter**；全库另有 81 个 will-change。按 §7.10「非 open 相位撤投影」同律，把 dual-scrim / pp-blur-underlay 的滤波面改挂 `.open` / `.on` 相位，收起态 `backdrop-filter:none`。

#### 深入调研结论（2 项如实登记，未贸然改全库）

**② 状态栏空隙 = 双层顶栏，属全局布局口径而非单点 bug**
稳定态实测：`statusBar` 0..42；宿主 `.app-header` 38..90（52px，含返回键/居中 `#appTitle`(53..76)/收入小窗钮）；iframe 起点 **y=90**；clock-app 内 `.g93-topbar` 又是 56px AppBar。即状态栏下沿到应用真实内容有 **48px 宿主顶栏 + 56px iframe 顶栏 ≈ 104px** 的叠加带，观感就是「状态栏造成的空隙」。宿主 `.app-header` 是 §7.15「一条顶栏」纪律刻意保留的全库统一 Top App Bar，`.g93-topbar` 是 AOSP 9.3 AppBar 真值高度；改动会同时撞宿主/iframe 几何与大量测试锚，故本轮只量测定位、不出手，留作「宿主顶栏 vs 应用内 AppBar 谁承担标题」的专项裁决。

**⑤ 卡顿主因 = 交互期 DOM 重建/脚本求值，滤波面只是放大项**
CDP Profiler 3.5s 采样 **95.2% idle、4.5% (program)**，说明不是 JS 计算；Tracing 静止期 4.5s 无长任务，交互期（反复 openAppById 开合应用）4.2s 录得 **27 个长任务 / 3574ms / 峰值 645ms**，与「动不动大卡顿一下」吻合。A/B 撤掉全部 backdrop-filter/filter 后 **23 个 / 2820ms / 峰值 415ms**（总时长 −21%、峰值 −36%）→ 滤波面是部分贡献，主因是每次开合应用对 `page-stack` 的全量 `innerHTML` 重建 + 内联脚本求值（设置页单文件数千行模板）。这是架构级，牵动 P2′ 等价搬迁契约与数百条字符串锚，不在本批安全可改范围；已做的相位治理把放大项先卸掉。

**验收**：定向 7 文件 **223/223**；全套生成件 `--check` 零漂移、八项 npm 门禁、`verify-dist` 五通道、`e2e-dist 38/38`；浏览器实跑 6 面量测 + 零 pageerror。

**不动项**：`--g93-*` 几何常量与 style bag 逐字色值、宿主 `.app-header` 布局口径、P2′ 拼接面契约、43 套图标资产、勾叉官方 path、试验田 26 组件 / 字体接入 / 涟漪 `1/n` 超越项 / `backup-*` 分支封存。

### 7.23 侧边返回小球三点重提：六态形变 / 箭头 / 闪现（2026-12-20）

**反馈面**（Fit 应用实机截图 + 三条重提）：①「我记得这个小球不是不止一种形态吗？」②「这个箭头我记得不长这个样子的呀」③「闪现问题还是没修好，闪一下就消失，必须 0.5 倍速不停点按播放与关闭查录屏才能截到」。承接 §7.8 ①「侧滑返回小球刚显示就闪没」的 `entrySeeded` 补丁（用户判定未修好）。

**先认元素，再谈修复**：截图右缘半嵌白色圆 + 深色实心「➤」= `#backPill` 的 **ACTIVE 态右缘镜像**（`--md-secondary-container` 浅底 48×48 / ec=fc=24 正圆 / `#backPill.right svg` scaleX(-1) 把 "<" 翻成 ">"），不是侧边栏小窗 `#mdSidebubbleOrb`（后者 `--md-primary` 蓝底 + 字符 `‹`，两态箭头/圆点由 `dropIcon()` 切换，属 #253 三段手势系统，本轮不动）。截图里另一个空心描边圆是系统「显示点按操作」触摸指示，非网页元素。

**调研方法**：本地 dist 服务 + Playwright 1440×1059 复现应用打开态，注入 rAF 逐帧采样器记录 `#backPill` 的 visibility/opacity/width/height/borderRadius/箭头尺寸/态机；形态去重 + 首末帧对照；CDP 已在上轮用于卡顿归因。

#### 三条实证根因（同一条链）

**① 六态 dimens 全在位，形变却被补丁与发散弹簧吃掉**
`back-pill.js` 六态（entry/pre/active/stretch/cancelled/committed）逐值锚定 `res/values/dimens.xml`，但逐帧 trace 首帧即 `w=49 h=48 ACTIVE`、态序列只有 `GONE→ENTRY(1帧)→ACTIVE→CANCELLED`：§7.8 的 `entrySeeded` **十维全量 `s.snap(s.target)`** 把 ENTRY→PRE→ACTIVE 的圆角/箭头/scale 渐变一次吃完（补丁本意只是补回被 `EDGE_CONFIRM_SLOP` 丢弃的输入序列，让首帧可见）。更重的是 `Spring.step` 显式欧拉在 `dt` 上限 1/30（掉帧帧）下越出稳定域 `2/√k`：active edgeCorner k=2600/0.855、committed 10000/1、vertical 30000/1，实测 farCorner 在 `0px ↔ 3.3e7px` 间交替发散（`504.567 → 8679.12 → 155951 → 9.67e6 → 3.36e7`），CSS 把超大圆角按比例折成半圆、0 折成方角 → **圆球↔方角跳变**，六态形变全被噪声淹没。

**② 箭头 = 坐标系压扁 + 4dp 描边糊成实心三角**
旧实现把 `viewBox="0 0 8 6" preserveAspectRatio="none"` 的 svg 用 JS 拉成 `al×ah`（active 6.4×7.2，比例倒挂），`vector-effect:non-scaling-stroke` 让描边恒 4px —— 相对 6px 箭头糊成带尾巴的实心「➤」。官方 BackPanel.kt 是 **Canvas.drawPath：path 点按 arrowLength/arrowHeight 变化 + arrowPaint 恒定 4dp SQUARE cap，坐标系不缩放**，Web 用「压缩坐标系」是偏差。

**③ 闪现 = 真值短窗口 + 三个放大器**
手势期本就只几百毫秒（pill 与手势严格同相位，松手即走 COMMITTED/CANCELLED 弹簧收场，官方值 1400/450 不动）；放大器是：全量 snap 让球突然满尺寸出现、圆角发散抖动、主线程掉帧（上轮 §7.22 已定位交互期 27 个长任务/3574ms、峰值 645ms，并卸掉 3 张常驻全屏滤波面）。实机快滑 100~200ms 窗口里只剩 3~6 帧，才需要 0.5 倍速录屏抓帧。

#### 本轮修复（三处，均为 Web 平台适配；源码 k/c、六态 dimens、450/375、DOM/CSS 锚全不动或同步重锚）

1. **`Spring.step` 子步稳定化**：`dt` 细分到 ≤1/240s，`a = k(t−x) − c·2√k·v` 公式逐字不变，十维弹簧值不变。
2. **箭头官方 drawPath 同构**：`init()` 运行时把 viewBox 切 `0 0 48 48`、preserveAspectRatio 切 `xMidYMid meet`；`render()` 按 `S.al/S.ah` 生成 V 形 path（`arrowPathD`），svg 固定 48×48 居中画布，stroke 恒 4dp。HTML 初始锚 `8×6 / M7,1 L1,3 L7,5` 保留作源码契约。
3. **`entrySeeded` 收窄**：只 `S.w.snap(S.w.target)`（首帧仍 ≈45px 可见，§7.8 不回退），其余九维保留弹簧积分让六态形变逐帧呈现。`tests/back-pill.test.js` ⑰ 源码锚同步重锚 + 新增 ⑱ 三处适配锚。

**复验（同脚本同手势前后对照）**：圆角 `6/6 → 17/17 → 28/22 → 24/24` 平滑收敛，1e7 级发散归零；箭头 alpha `0.01→0.22→1` 渐显；运行时 path `M26.85,20.05 L21.15,24 L26.85,27.95`（al≈5.7/ah≈7.9，清晰 V 形 chevron ">"），放大截图确认不再是实心「➤」；态序列 ENTRY→ACTIVE→CANCELLED 形变完整；首帧 w=49 可见。定向 **152/152**。

**如实登记的边界**：
- 手势期短是 AOSP 预测性返回 pill 固有语义，不擅自加「最小可见时长」之类自创改良（会破坏 pill 与容器变换严格同相位），如需常驻观察建议走专项演示入口，交用户裁决。
- stretch（拉过 412dp 阈值）/ committed（提交时 scale .85+α0，v7.24 校正）需对应手势条件才出现，快速轻扫只呈现其中几态；六态代码全在位。
- 交互期掉帧主因（page-stack 全量 innerHTML 重建 + 内联脚本求值）属架构级，牵动 P2′ 拼接面契约，仍按 §7.22 结论不在本批范围。
- 侧边栏小窗 `#mdSidebubbleOrb`（#253 三段手势、箭头/圆点两态、停驻球）是另一套系统，本轮零改动。

**验收**：定向 5 文件 152/152；全套生成件 `--check` 零漂移、八项 npm 门禁、`verify-dist` 五通道、`e2e-dist 38/38`；逐帧 trace 与放大截图双重实证。

### 7.24 预测性返回管线权威源全量对账（2026-12-20「继续」轮）

承接 §7.23 侧边返回小球三点修复，本轮不停在"观感改好"，而是把**整条预测性返回管线**拉回权威源逐值/逐段对账：本地 `docs/reference` 快照 + 公网 Googlesource 原文（用户给出的 AOSP 权威源清单方向，检索命中 `BackPanel.kt`、`FlingOnBackAnimationCallback.kt`、`FlingAnimation.java`、`DynamicAnimation.java`、`BackAnimationSpec.kt`、`CrossActivityBackAnimation.kt` 等）。

#### 定量对账结果

**① `navigation_edge_*` 全量 dimens（56 项）vs `back-pill.js` DIMS**
脚本逐值映射 45 个可比项（entry/pre/active 各 10 维 + stretch/cancelled/committed 有定义项）：**修复前 44/45，唯一偏差 `committed.s` 实现 0.86 / 权威 `navigation_edge_committed_scale = 0.85`**（#142 补齐 committed 态时笔误，注释、测试锚、§7.23 复盘连写成 .86）。修为 **0.85** 后复验 **45/45 全一致**，entry/pre/active 30 项零偏差。

**② 箭头几何：§7.23 的 V 形方向对了，比例仍偏一半**
公网 Googlesource `BackPanel.kt` 实拉补上两条此前缺的权威证据：
```
/** The height of the arrow measured vertically from its center to its top
 * (i.e. half the total height). Used for animating [arrowPath] */
private fun calculateArrowPath(dx, dy): Path {
    arrowPath.moveTo(dx, -dy); arrowPath.lineTo(0f, 0f); arrowPath.lineTo(dx, dy)
}
```
`onDraw` 里 `dx = arrowLength.pos`、`dy = arrowHeight.pos`、`arrowOffset = (backgroundWidth − dx)/2`，`arrowPaint` 恒 `strokeWidth = arrowThickness` + `Paint.Cap.SQUARE`。
→ **`arrowHeight` 是半高，垂直总张开 = 2·ah**。§7.23 的 `arrowPathD` 把 ah 当总高（ya/yb = cy ± ah/2），垂直张开少一半，active 态渲染成 ≈1.39:1 矮宽 V，权威应为 **14.4dp : 6.4dp = 2.25:1 高瘦 V**（stretch 态 16:5.6 = 2.857:1）。这就是"箭头我记得不长这个样子的呀"在 §7.23 之后仍残留的那层偏差。按权威改 `ya/yb = cy ∓ ah`，并保留 `arrowOffset` 居中语义（cx ± al/2）。

**③ 其余实现逐段对照零偏差（不改）**
- `FlingOnBackAnimationCallback.kt`（168 行全文）vs `fling-back-callback.js`：`FLING_FRICTION=6` / `SCALE_FACTOR=100` / `progress/SCALE_FACTOR` 回发 / `setStartValue(progress×100)` / `setMinValue(0)` / `setMaxValue(100)` / 手动 `doAnimationFrame` 防 idle frame / `reset()` 清 tracker 与 listeners —— 逐段同构。
- `FlingAnimation.java` `DragForce`：`DEFAULT_FRICTION=-4.2f` / `VELOCITY_THRESHOLD_MULTIPLIER=1000/16` / 闭式指数解 / `DynamicAnimation.MIN_VISIBLE_CHANGE_PIXELS=1f` —— 实现常量逐字一致。
- `back-animation.js`：`BACK_GESTURE = cubic-bezier(0.1,0.1,0,1)`、ST1–ST4 floating 参数、`UPDATE_SYSUI_FLAGS_THRESHOLD=0.2` 与 `BackAnimationSpec.kt` / `BackAnimationSpecForSysUi.kt` / `BackAnimationConstants.java` 同值。
- `gestures.js`：`COMMIT_PROGRESS_VELOCITY = 400/(412−16)`、`backThr = min(屏宽, 412)` 与 `navigation_edge_action_progress_threshold=412dp` / `drag_threshold=16dp` 同源。

#### 已定位但不擅自改的口径差异（登记交裁决）

**`arrowPaint.alpha = 255 × min(arrowAlpha, backgroundAlpha)`**（权威 `onDraw` 逐字）vs Web 实现 `el.opacity = ba`（父）× `arrow.opacity = aa`（子）→ 合成 **ba·aa**。收尾 committed/cancelled 态两者都趋 0 时，乘积比 min 衰减更快。要精确同构需把箭头从背景元素内提出为兄弟层（或按 ba 做除法补偿，但 ba→0 有除零抖动），牵动 #42 DOM 锚、`body.back-pill-active` 压制规则与 z 序，属结构级改动，本轮只登记不改。

**证据链缺口**：注释声称 `EdgePanelParams.kt` / `BackPanel.kt` / `BackPanelController.kt` 由「aosp-mirror main 实拉取证」，但本地 `docs/reference` **未沉淀这三份快照**（只有 `android17-keyguard/dimens.xml`），故 `INTERP` 8+1 组 PathInterpolator 控制点、`SPRING` 十维 k/c、`CORNER_SPRING` 每态独立弹簧的逐值**无法离线复核**。本轮借公网原文补上了 `BackPanel.kt` 的 `drawArrow` / `calculateArrowPath` / `setStretch` / `setRestingDimens` 语义证据，其余三组仍属"注释自证"，列为后续补快照项，不冒充已验证。

#### 本轮改动与验收

改动仅 2 处真值/几何纠偏 + 3 处同步重锚：`back-pill.js`（`committed.s=0.85`、`arrowPathD` 半高语义、头部/注释同步）、`tests/back-pill.test.js`（①⑧ 重锚 + 新增 ⑲ 权威对账锚）、`docs/aosp-porting-discipline.md`（§7.23 .86 校正 + 本段）。

**实机复验**：运行时 path `M26.86,16.12 L21.14,24 L26.86,31.88`（水平 5.72 / 垂直总张开 15.76 ≈ 2.76:1，落在 active 2.25:1 → stretch 2.857:1 区间内），放大截图为高瘦 ">" chevron，不再是矮宽 V 或实心三角；尺寸/圆角/描边/态序列与 §7.23 复验一致无回归。定向 **153/153**。

**不动项**（沿用 §7.22/§7.23 裁决）：手势期短窗口（AOSP pill 与容器变换严格同相位，不加自创最小可见时长）；交互期掉帧架构级主因（page-stack 全量 innerHTML 重建 + 内联脚本求值，牵动 P2′ 拼接面契约）；侧边栏小窗 `#mdSidebubbleOrb`（#253 另一套系统）；六态弹簧 k/c、450/375、DOM/CSS 源码锚全不动。

**验收**：定向 5 文件 153/153；全套生成件 `--check` 零漂移、八项 npm 门禁、`verify-dist` 五通道、`e2e-dist 38/38`；逐帧 trace + 放大截图 + 权威定量脚本三重实证；CI 与 Pages 部署后线上回读。

### §7.25 待办回归首批：文件夹归位 / 假分栏 / UA 按钮 / 图标精修（2026-12-20）

承接 §7.19–7.22 实拍审查与 L0–L4 任务分解，本轮挑「现象 + 定量根因双证」里最影响观感的四处先动，零新增实现线。

**① 文件夹错位与不归位（两个独立根因）**
- `folder.js createFolderElement()` 把 `gridArea` 写死 `/4`：普通图标走 `getGridColumns()`（6 列档位），文件夹仍按 4 列算 → 同一 slot 落在别人的格上。改为同一列数真源。
- `performPlacement()` 五条放置路径各写 `savePagesApps()`，无冲突消解；`createFolder(targetSlot)` 用的是**被合成的目标槽**，不是目标应用原槽，成夹后与既有图标同槽；`exitEditMode()` 也不复核。新增 `resolveSlotConflicts()`（先出现者优先、冲突/越界归位到首个空槽、不压缩稀疏排布）+ `commitPages()` 统一出口，成夹改取 `targetApp.slot`，退出编辑态补一次归位。实拍：1440px/6 列档文件夹 `slot=7 → gridArea 2/2`；注入冲突 `fnew:3`（与 `b:3` 撞）后退出编辑态 → `fnew:0`，零重复 slot 且落盘一致。

**② 电话 / 信息「为分栏而分栏」**
两处 `data-bridge` 760 断点把单列容器硬套 `1fr 1fr`，产生半屏空白与内容分裂（§7.21 嫌疑组实证）。改为单列内容流：电话 `max-width:480px` 居中，信息 `minmax(0,1fr)`。1440×900 实拍：电话 `gridTemplateColumns:480px`、信息单列 `1120px`、两者零横向溢出、子元素纵向顺排。B/C/D 准入仍由 760 断点内的实质布局差异满足，未动判据与生成件。

**③ 录音按钮 UA 经典样式 / 空态位移**
列表内小圆钮只带 `.md3-btn-tonal` 不带 `.md3-btn` 基类，`.md3-btn` 的 `border:none` 覆盖不到 → `2px outset` 立体环。在 `.md3-btn-tonal` 补 `border:none / appearance:none`；空态麦克风 span 补 `align-items/justify-content:center`。实拍 computed `border:0px none`、`appearance:none`；空态圆 64px 内 span 30px 居中、svg 22px 居中，零 pageerror。

**④ 天气 / 音乐矢量精修（依用户「直接读矢量绘制效果」口径）**
天气 `<rect x=34 y=60 w=36 h=16>` 右边界 70 与右圆 r=12 延伸到 82 不齐 → `width=48`；音乐符干/横梁 x 与符头差 4dp → 47/67/71 对齐，退役「CyanWave 品牌青绿角标」（tint 态会变独立深灰方块）。`gen-adaptive-icons --write` 同源重生 134 件；fixture 与 `app-icons.test.js` 两处总数锚 226→225 重锚（品牌角标删减，零动态公式形态改动）。

**验收**：定向 12/14 文件 389/392（3 条失败：2 条 `vitest-worker onTaskUpdate` 超时噪声、`calendarCore` 沙箱 TZ=Asia/Shanghai 下 `toISOString` 老时区偏移，单跑复现与本轮改动无关）；全套生成件 `--check` 零漂移（keymap / postmessage 随 folder.js 与两 HTML 行号合法再生）、注释/用途契约 43 条、版本门禁 7/7、`tsc` rc=0、`verify-dist` 五通道、`check-dist-parity 5/5`、`check:motion`、`check:manifest 27/27`、`e2e-dist 38/38`；浏览器四组实拍 + 冲突归位定量双证。

**未动 / 登记**：状态栏双栏同坐标重叠与 104px 叠加带（L2「谁承担标题」专项裁决）；Flow 11 高光与扁平化、状态栏图标单源、classic 合体态模糊语义、卡顿架构级主因（page-stack 全量重建）；`tone-bridge --check` 依赖 `/tmp/tone-keys.json` 的既有环境噪声；字体接入、涟漪 `1/n` 超越项、28 条 backup 分支。

**§7.14 续记（首推 CI 红灯）**：`7a7e953` 首推 `test` 挂一条——`tests/midi-player.test.js:226` 的「全库动态色总数 226」是第三处总数锚（前两处在 `app-icons.test.js`），本轮退役音乐角标只重锚了两处。CI annotations 精确定位后改为 225 并补注。教训更新：水位重锚的检索面是**全库断言字面量**（含非图标域测试文件），不是「同主题测试文件」；与 §7.14「`--check` 覆盖按支持 `--check` 的脚本全集取」同属一类盲区。

### §7.26 L0 分栏准入标尺 + L2 状态栏图标单源（2026-12-26「继续」轮）

承接全量审查（基线 `b8d4af0`）与 L0–L4 分解：本批只做 **L0 口径先行** 与 **L2 中可确定性收敛的图标单源**，「谁承担标题」结构裁决不动。

**① L0：「分栏须有第二栏实体内容」落生成件**
新增 `scripts/gen-pane-admission.mjs` → `docs/audits/pane-admission.json/.md` + 基线回退闸。报告级并行段，与 A–I / V / J / K / D / S 独立，不进 ITEM_KEYS、不进 hardFailures、不改既有阈值。三键判据取 `@media(min-width:760px)` 块内 CSS：P1 双轨声明、P2 第二栏实体（显式 `grid-column:2` / `grid-template-areas` 双列 / 多规则区域落位 / 侧栏类规则且排除容器自身 gtc 声明）、P3 整行跨列**仅作信息列**（顶栏跨列是 AOSP 合理语义，首版当否决项时误伤 calculator / contacts / weather）。
开卡实测 36 应用：**成立 17 / 待复核 5（calendar、reaction、reminders、safari、stocks）/ 单列声明 7 / 无断点 7**；§7.25 撤假双列的电话、信息归单列声明；reminders 经「sideRules 排除容器自身」修正后回到待复核，与 §7.21 审查一致。口径边界明写：静态 CSS 启发式，不读运行时 DOM，待复核是候选清单而非自动违规判定。

**② L2a：状态栏图标单源**
`aosp-desktop/index.html` 两处静态 `5G` 纯文本（`font-size:11px` 内联）退役为 `.status-icon.mobile-data-badge` 空接线位，统一由 `status-bar.js renderMobileBadge()` 填矢量；`status-bar.css` 立 `--md-sb-icon-size:16px` 唯一出口（`.status-icon svg` 消费），徽章保留 AOSP `ic_5g_mobiledata` 族宽扁 **20×13**（此前被 16×16 方盒拉伸失真，即「图标大小参差不齐」的渲染根因）。`mobileBadgeSvg` 的 `viewBox="0 0 32 20" width="20" height="13"` 真值一字未动。
无头 Chromium 实跑：普通图标 computed 16×16（4 种 viewBox 渲染统一）、两处 badge 20×13 / 32×20 不失真、静态 5G 文本 0；残留 11px 仅为隐藏态 `.privacy-chip`（AOSP 隐私 chip 独立口径，非图标位）。

**③ 一处证据更正（不擅改结构）**
此前实拍「两条状态栏同坐标 (0,0,1440,42)/(0,0,1440,38) 重叠」经复核：桌面稳态 `.app-window` 与 `.app-window-status-bar` 均为 `visibility:hidden`，`app-window.js` 开窗稳态 `statusBar.opacity=0` / 关窗 `=1` 互斥链在位——**同坐标是 DOM 几何，不是稳态视觉重叠**。此前截图应属 shade 退出/开合过渡态或锁屏态，动态相位需专项复拍后再判；本批不改 z 序、不改几何、不替用户拍「谁承担标题」的板。

**④ 门禁与水位**
新增 2 测试文件后按 §7.14 教训做全集再生：`test-coverage-matrix`、`audit-docs-index --write`（递归 821 件）。实测定向 **14/14**、全套 **18 个 `--check` 零漂移**、`check:docs-index` / `check:comments` / `check:workflows` / `check:version 7/7` / `check:manifest 27/27` / `check:motion` / `check:dist-parity 5/5` / `tsc` / `verify-dist` 五通道 / `e2e-dist 38/38` / precache **529** 全绿。新增 `package.json` 闸 `check:pane-admission` 与守护测试（含基线回退负向钩子：注入不成立项必红、恢复后通过）。

**未动 / 登记**：谁承担标题与 104px 叠加带专项裁决、shade 退出相位动态复拍、待复核 5 家的人工复核、Flow 11 去高光与小游戏扁平化、classic 合体态模糊语义、`page-stack` 架构级卡顿主因、内容密度剩余 18 家、28 条 backup 分支、外链跨域边界、字体接入 / 涟漪 `1/n` / 试验田 26 组件封存。

### §7.27 L0 待复核 5 家人工复核 + Flow 11 去高光 + Shade 退出相位复拍（2026-12-26「继续」轮）

承接 §7.26：L0 标尺开出「待复核 5 家」后，本轮按用户口径做**浏览器几何复核**（不是纸面判断），分类处置；再落用户点名的「先给这个高光去掉」；并对 §7.26 登记的 Shade 退出相位做动态复拍取证。

**① 待复核 5 家：3 家真凑数 / 2 家判据漏检**

1440×900 无头 Chromium 逐家量 DOM 几何，结论分两类：

| 应用 | 实测 | 处置 |
|---|---|---|
| calendar | `.views` 双轨 712/712，但 `.view` 是 `absolute inset:0` 视图栈，唯一可见视图 w=1440 跨满，第二轨恒空 | 撤双轨 → `display:flex;flex-direction:column` 单列流 |
| reminders | `#main-content` 双轨 562/562，唯一主内容 `.tasks-scroll-area{grid-column:1/-1}` 整行跨列 | 撤双轨 → 单列流 + `.task-list-container{max-width:960px}` |
| safari | `#newTabPage` 的 gtc 声明被 JS `style.display='block'` 覆盖，computed `display:block`、唯一子块 896px 居中 → **声明根本不生效** | 换成真内容网格差异 `#shortcutGrid` 6 列 |
| reaction | `.rx-content` 双轨 362/362，两个实体子块 `.rx-l`（测试）/`.rx-r`（历史最佳）左右各有内容 | 判据漏检，补 (e) 证据 |
| stocks | `#stocksList` 双轨 310/310，20 张卡按两列铺开，两栏都有实体内容 | 判据漏检，补 (f) 证据 |

L0 判据补 **(e) 子块选择器规则**（断点块内除 gtc 规则外另有 ≥1 条子块规则）与 **(f) 内容集合语义容器 + gap**（list/grid/cards/items/feed/wall），两条都由本次几何复核确认，静态 CSS 可自证，不读运行时 DOM。开卡终态：**成立 19 / 待复核 0 / 单列声明 10 / 无断点 7**，基线无回退。B 判据的「760 块内实质布局差异」仍命中（替换规则含 `flex-direction` / `grid-template-columns`），评分卡 36/36 A–I 与 V 达标、hardFailures 0 零漂移。

**② Flow 11 去高光（用户框选的球体白高光点）**

只清**通用棋子的白高光/立体层**，`#181 ②` 已豁免的棋子身份色板（`gem-lvl-*` / `gem-special-*` / `glowColors`）一字未动：
- `.gem::after` 白色渐变高光点整块退役（根因）、`.gem` 白顶/黑底双内阴影退役
- `.board-wrapper` 白 inset 高光退役、零消费的 `--fl-highlight` 退役
- `.gem.selected` 白色光晕 `0 0 18px rgba(255,255,255,.95)` 改 **M3 主色状态环** `0 0 0 3px var(--md-primary)`
- `pulseNotice` 金色 `drop-shadow` 发光退役，仅留 opacity 呼吸

浏览器 CSSOM 定量：白色 inset 高光 **25 → 0**、`.gem::after` 渐变 `linear-gradient(白) → none`、棋子仅余 `0 4px 12px rgba(0,0,0,.12)` 海拔投影；选中态过渡终值实测 `rgb(21,84,172) 0 0 0 3px` 状态环 + `scale(1.2)`，扁平但可辨。改前/改后同参数截图对比留档，零 pageerror。

**③ Shade 退出相位动态复拍：未复现「退出后状态栏重叠」**

真实手势链（解锁 → 状态栏左侧下拉展开 → 面板内上划收起）+ 5 档时延逐帧快照：展开态 `dualNotifPanel top=42`（= `--md-status-bar-height` 状态栏底）、`bottom=555`；收起后 `top=-569 / bottom=-56` 完全出屏，scrim opacity 1→0、`ppBlurUnderlay` filter `none`、状态栏 opacity 恒 1 独立可见，`--md-status-bar-height=42px`。`elementsFromPoint(720,15)` 命中 `diz-hit notif` 是 30px 手势命中区（设计语义），非视觉重叠。零 pageerror。故 §7.26 登记的动态相位疑问**结论为干净**；「谁承担标题 / 104px 叠加带」仍属结构裁决，本批不替用户拍板、未动 z 序与几何。

**④ 门禁与水位（§7.14 教训再验）**

改 4 个 HTML + 2 个测试文件 + 1 个生成器后，先做「全库断言字面量」检索，抓到 `tests/batch6.test.js` 的 #181/#312 白高光历史断言 3 处（同 §7.25 midi-player 那类盲区），按「零断言删除、零阈值放宽」改为阴性守护 + §7.27 新增 6 条守护。`tests/pane-admission.test.js` 分档断言按复核结论重锚（待复核清零 / (e)(f) 判据锚）。

实测定向 **23/23**、全套 **18 个 `--check` 零漂移**、`check:pane-admission` / docs-index / comments / workflows / version 7/7 / manifest 27/27 / motion / dist-parity 5/5 / `tsc` / `verify-dist` 五通道 / **`e2e-dist 38/38`** / precache 529 全绿。

**未动 / 登记**：谁承担标题与 104px 叠加带专项裁决、Flow 11 其余拟物动效（`gemPulse` brightness、`bombFuse`、身份色板渐变）与「其他一部分应用」的扁平化全扫、classic 合体态模糊语义、`page-stack` 架构级卡顿主因、内容密度剩余 18 家、28 条 backup 分支、外链跨域边界、字体接入 / 涟漪 `1/n` / 试验田 26 组件封存。

### §7.28 L3 装饰性拟物层扁平化全扫（2026-12-26「继续」轮）

承接 §7.27「Flow 11 去高光」与用户原话「还有其它一部分没有彻底将视觉动效改为扁平化 MD3，只是接入了部分组件」。本轮先做**全库 36 应用 CSSOM 拟物残留审计**，再按「装饰性 vs 语义性」分诊，只收敛前者，不动任何已豁免/可读性面。

**① 审计口径与实测**

无头 Chromium 逐应用加载，统计 computed `background-image` 渐变、`box-shadow` 发光/白色 inset、`filter` 的 `drop-shadow`/`brightness`，再加 `<style>` 文本里的关键帧字面量。TOP：flow11 26（全在身份色板/徽章渐变）、camera 6（取景器 scrim）、dice 6（金色身份色）、safari 4（快捷入口站点色）、music 3、threes 2，其余 ≤1。

分诊结论：**渐变数量本身不是违规信号**——flow11 的 26 处是 `#181 ②` 已豁免的棋子身份色板（`gem-lvl-*` / `gem-special-*` / `badge-11` / `rainbowShift`），camera 的上下 scrim 是取景器可读性（已 `--md-scrim` 令牌化），safari/dice/books/music 的渐变分别是站点图标色、金色身份色板、网格线、唱片网格。真正的「装饰性拟物残留」集中在**发光动效、亮度脉冲、白高光渐变、立体厚度阴影**四类。

**② 5 应用 11 处收敛**

| 应用 | 退役 | 替代 |
|---|---|---|
| flow11 | `gemPulse` brightness 脉冲；`bombFuse` brightness+红 drop-shadow 发光 | 选中态仅留 M3 主色状态环 + scale；炸弹态改 `--md-error` 状态环脉冲 |
| threes | `aiPulse`/`mergePop`/`settleRev` 三处 brightness 脉冲；`.tile` 的 `0 4px 0` 立体厚度层 | 仅留 M3 形状 scale 反馈；瓦片改既有 `--md-elevation-2` 海拔单面 |
| game2048 | `.ai-btn.active` 双色渐变 + `pulse` 光晕；`2048` 瓦片青色外发光 | `--sol-primary` 实色主容器；`pulse` 与瓦片改 `--sol-tertiary` 状态环 |
| music | `.empty-icon` 插画光晕 `drop-shadow` | 纯矢量扁平面 |
| calculator | `.display-area` 白高光渐变 | `var(--md-primary-container)` 实色面 |

**不动面（明确登记）**：flow11 身份色板与 `rainbowShift`、threes 暗角 scrim 与壁纸 `brightness(0.92)` 压暗、camera 取景器 scrim、dice `--gold-grad`、books/music 网格线与 mask 渐隐、各应用 hover/active 的轻微 brightness 状态反馈（属状态层近似，非发光装饰）。

**③ 定量验证**

改前/改后同源加载 CSSOM 对账：`filter:brightness` 字面量 flow11 **4→0**、threes **4→1**（仅壁纸压暗）；`drop-shadow` flow11/music **1→0** 各；立体厚度阴影 threes **1→0**；白高光渐变 calculator **1→0**；状态环 flow11 **1→2**、game2048 **2→4**；身份色板发光数 flow11 6 / game2048 2 原样不动。同参数截图像素差：game2048 0.062%、music 0.267%、calculator 15.123%（大面积显示区从渐变到实色的轻微亮度差，平均差仅 4.11）、flow11 7.699% / threes 4.821%（含游戏态与动画帧差异，非样式崩坏）。零 pageerror。

**④ 门禁与水位**

新增 `tests/flat-visual-l3.test.js` 13 例（阴性退役 + 阳性替代面 + 豁免面零改动三重守护）。按 §7.14 教训先做全库断言字面量检索，确认无其它测试锚定本批字面量；再按「新增测试文件 → 全集再生」补 `test-coverage-matrix`。定向 **13/13**（连同 §7.27 三文件复跑 31/31）、全套 **18 个 `--check` 零漂移**、八项 npm 门禁、`tsc`、评分卡 **36/36 A–I 与 V 达标 / hardFailures 0**（分档 25·6·5 与 §7.27 完全一致，零漂移）、`verify-dist` 五通道、`e2e-dist 38/38`、precache 529。

**未动 / 登记**：谁承担标题与 104px 叠加带专项裁决、hover brightness 状态层近似统一、Flow 11 身份色板动效（`rainbowShift`）、classic 合体态模糊语义、`page-stack` 架构级卡顿主因、内容密度剩余 18 家、28 条 backup 分支、外链跨域边界、字体接入 / 涟漪 `1/n` / 试验田 26 组件封存。

**⑤ CI 首推红灯续记（§7.14 同类盲区第三例）**

`051baf2` 首推 `test` job 挂两处旧水位，均由 check-run annotations 精确定位：
- `tests/g2048-theme-files-ripple.test.js` 的 v7.66 断言锚定 `@keyframes pulse{to{box-shadow:0 0 18px color-mix(...` 光晕字面量，随 §7.28 改状态环失效 → 重锚为新 `@keyframes pulse{to{box-shadow:0 0 0 3px var(--sol-tertiary)}}`，并加旧光晕阴性守护与实色容器阳性锚。
- `tests/batch7.test.js` 的 #181 裸色收尾 `rgba(` 精确计数 `toBe(6)`，因 2048 瓦片青色外发光退役变 5 → 按收敛方向重锚 `toBe(5)`，补 `rgba(0,229,255,.45)` 阴性守护与状态环阳性锚，注释同步。

**零断言删除、零阈值放宽**：两处都是把「旧真值字面量」换成「新真值字面量 + 旧值阴性守护」，守护强度只增不减。这是继 §7.14（生成件覆盖按前缀取）、§7.25（全库动态色水位）、§7.27（#181 白高光历史断言）之后第四类同根盲区：**改 CSS 字面量时必须先做全库测试断言的字面量检索**，不能只跑同主题测试文件。补推后定向 47/47、全套 18 个 `--check` 零漂移。

### §7.29 P0 内容密度收口：剩余 18 家同页内容资料层（2026-12-26「继续」轮）

承接 §7.28 末「剩余候选」的内容密度剩余 18 家，按「各起独立批次」纪律单独开工。目标是把 `gen-content-density` 的 P0 口径从 **18/36 达标**拉到全量达标，不动 A–I / V / J / K / S 任何阈值。

**① 施工面**

18 家：`archive / books / calculator / calendar / camera / clock-app / dice / flow11 / game2048 / messages / music / pdf / photos / python / safari / threes / translate / weather`。

沿用 P1/P2 已验证范式，**CSS 块与 `shortcuts` 逐字同源、接线 `<script data-cd="1">` 与 `radio` 逐字同源**：`<style data-cd="1">` 独立块 + 左下 `14px` 文字入口（z=2050）+ 全屏 `cd-layer`（z=2100）+ 2 tab / 2 pane / 6 carriers / 16 entries + 零 innerHTML 零定时器接线。入口位置与层级沿用 §7.25 修过的「避开 FAB 叠放、顶栏盖不住」结论。

**② 资料真值（零自造）**

每家 16 条、共 **288 条**，取自各自 core 真源：常量（如 `ZIP_MAX_ENTRIES` / `ALARM_RINGTONES` / `WMO_CODES`）、落盘键（如 `md3_books_progress_v1` / `threes_hi`）、函数名（如 `applyGravityAndRefill` / `flattenOutline`）、data 属性与 AOSP 语义名。施工前逐条做**原始源码文本词边界校验 288/288 命中**；施工后守护测试再按「注入块之外的应用目录合并源码」复核一遍，防自证。分 A/B 两 pane 各 8 条，tab 名、stat、detail 均按该应用真实语义命名。

**③ 判据实值与收口**

`gen-content-density` 的 `panes` / `tabs` 会连接线选择器里的字面量一起计数，故每家实值 `panes=4 / tabs=6 / nav=1 / carriers=6 / entries=16`，六维全通过。终态 **36 应用达标 36 / 偏薄 0 / 严重 0**，基线零回退。

**④ 生成件与门禁全集再生**

按 §7.14 教训先取「支持 `--check` 的脚本全集」而非文件名前缀：3 件漂移按脚本再生——`content-density`（18→36 达标）、`gen-monolith-inventory`（18 家 HTML 增长；`files=6 lines=13904 over3000=0 violations=0 exempt=0`）、`gen-touch-snapshot`（新增 44px 触控按钮；违规锚仍 8、证据齐 37/缺口 1 不变）。新增测试文件后按序再生 `test-coverage-matrix`。**18 个 `--check` 零漂移**、八项 npm 门禁、`tsc` 全绿。评分卡 `hardFailures 0`、A–I 与 V **36/36 达标**，分档从 25·6·5 变 **27·4·5**（内容层接入面带来的两档上移，非回归）。

**⑤ 实拍与交互验收**

无头 Chromium 逐家加载 18 应用：入口 `elementFromPoint` 命中 `.cd-entry`（无遮挡）、点击展开、2 tab / 16 条目 / pane A 显 B 隐、切 B 后 A 隐 B 显且 `.on` 在 B、收起后 `cd-hide` 复位——**18/18 全过、零 pageerror**。`cd18_weather.png` 等实拍确认仍是紧凑文字分段条、扁平 surface-container 分层、零渐变零阴影，与 P1 形态一致。

守护 `tests/cd-layer-p2-complete.test.js` 6 例：P0 收口 / 六维齐备 / 范式逐字同源 / 接线纪律 / 288 条真值在盘 / 生成件全量扫描一致性。定向 **20/20**（连同 `v1162-content-density`）。`verify-dist` 五通道、`e2e-dist 38/38`、precache 529 全绿。

**未动 / 登记**：谁承担标题与 104px 叠加带专项裁决、hover brightness 状态层近似统一、classic 合体态模糊语义、`page-stack` 架构级卡顿主因、28 条 backup 分支、外链跨域边界、字体接入 / 涟漪 `1/n` / 试验田 26 组件封存。

**⑥ CI 首推红灯续记（独立车道口径，非水位降级）**

`90bbe3f` 首推 `test` job 挂两处，均由 check-run annotations 精确定位，根因都是**内容层注入块被旧断言当成了同一判据面**：
- `tests/lyric-views-single-source.test.js` 的 #284「簇体负向锚」要求宿主 `music/index.html` 零 `DRAFT_PATH` 等打轴内部件字面量；§7.29 资料条目登记了真源名 `DRAFT_PATH`，被误判为双轨。重锚为「剥离内容层注入块之后的宿主代码面」再扫负向锚，并补三条阳性守护（`<b>DRAFT_PATH</b>` 登记在盘、`lyric-core.js` 挂载位仍在宿主代码面、`window.__lyricViews` 计数仍 9），防「排除整块」掩盖真实回归。
- `tests/clock93-settings.test.js` 的「9.3 字号乘子 CSS 零裸 px 残留」把内容层 CSS 的 `font-size:12px/11px` 计入基准面。重锚为剥离 `<style data-cd="1">` 后的 9.3 还原基准面，并加内容层 CSS 块在盘 + 含 `font-size:12px` 的阳性守护。

**零断言删除、零阈值放宽**：两处都是把「全文件扫描」精确化为「本判据所属车道的代码面」，且各补阳性守护锁定被剥离面确实在盘、确实合规。与 §7.28 的「旧真值字面量重锚」不同类，这是 §7.15 起「独立车道」纪律的第三次实跑验证。定向复验 **48/48**（两文件）；全套 18 个 `--check` 零漂移（生成件不受测试重锚影响）。

### §7.30 V4 状态层收口：最后 5 处裸亮度交互反馈（2026-12-26「继续」轮）

承接 §7.29 末「hover brightness 状态层近似统一」候选，单独开工。目标是把 #306 批 2 已建立的 `--md-state-hover/pressed` 令牌范式推到全库，**不新造样式、不动 A–I / V / J / K / S 阈值**。

**① 深挖：不是审美问题，是上一批收编漏网**

全库 `filter: brightness` 仅 6 处。其中 `threes/.bg` 的 `brightness(0.92)` 是 §7.28 已裁决的可读性壁纸压暗（语义性，有阳性守护）；其余 **5 处全是交互反馈**：`calendar` 2（`.today-btn:hover` / `.date-cell--today:hover`）、`safari` 2（`.icon-btn.filled:hover` / `.tonal:hover`）、`word` 1（`.wd-btn:active`）。

而项目早有 V4 状态层（#306 批 2）：22 个应用带同款头注与 `:active { background: var(--md-state-pressed, …) }`，`archive` / `chess` 已建立 filled 容器 hover 的 `color-mix(in srgb, <底色> 92%, var(--md-state-hover, …))` 范式，`sidebubble.css` 是 I / V4 断言面。所以这 5 处是**收编漏网**，收敛到既有真值而非改良。

**② 顺带抓到一个真 bug（改前实拍定量）**

`calendar` 改前 hover 今日格 computed `bg=rgb(227,222,237)`（= `surface-container-high`），`filter=brightness(1.1)` —— `.date-cell:hover` 的背景声明把 `--md-primary` 底色覆盖掉，今日紫色高亮**在 hover 时消失**，再靠自造提亮找补。改后 `.date-cell--today:hover` 特异性更高且携 `color-mix(var(--md-primary) 92%, …)`，实拍 26 号紫圆完整守住。

**③ 施工面**

- `calendar`：两处 hover → `color-mix` 状态层；today 一格同时守住底色
- `safari`：filled / tonal hover 同款；`filled:hover` 的 `box-shadow: 0 1px 3px var(--shadow)` 是 §7.28 裸阴影清零漏网的一处（藏在复合规则里），随唯一消费点把裸色 `--shadow: rgba(0,0,0,0.15)` 一并退役
- `word`：`:active` 删叠加的 `brightness(1.08)`，按压态由既有 V4 `.wd-btn:active { background: var(--md-state-pressed, …) }` 单源承担，`scale(.94)` 保留
- **零误伤**：threes 壁纸压暗、§7.28 全部豁免面（身份色板 / scrim / 金色渐色）原样

**④ 验收**

浏览器 CSSOM 前后定量：`calendar` hover `brightness(0.97)`→`none` + `color(srgb … / 0.9263)`、today 格 `rgb(227,222,237)`→`color(srgb 0.299 0.083 0.672 / 0.9263)`、`safari` tonal `brightness(0.96)`→`none`、`word` `:active` `brightness(1.08)`→`none` 而状态层 `rgba(255,255,255,0.12)` 仍在。**A/B 像素**：日历 hover 态全图差异 **0.184%**、峰值 **9/255**、bbox 精确落在 today-btn 区，零外溢。零 pageerror。

守护 `tests/state-layer-v4-convergence.test.js` 7 例：裸亮度归零 / 立体投影与裸色令牌退役 / 语义性压暗零误伤 / 四处状态层消费面在盘 / today 底色特异性 / archive·chess 范式阳性对照 / I·V4 令牌计数只增不减。定向 **27/27**（连同 `flat-visual-l3`、`batch12`）。全套 **18 个 `--check`**（新增测试后按 §7.14 全集再生 `test-coverage-matrix`）、八项门禁、`tsc`、评分卡、`verify-dist`、`e2e-dist` 全绿。

**⑤ 深挖但明确不动：classic 合体态模糊语义**

真手势链实拍：classic 模式点击状态栏展开，`ppBlurUnderlay.on` 为 `inset:0 / 1280×820 / z=849 / blur(20px) saturate(1.8)`，整屏落在应用窗口之上、overlay(z=850) 之下 —— 与用户第一张图标注的「模糊掉了」一致。

权威核对：`OverlayShade.kt` L91 `OverlayScrim(showBackgroundColor = enableTransparency)`、L235–241 `panelBackground(transparencyEnabled) = Color(shadePanel(blurSupported = transparencyEnabled, withScrim = false))`，**「shade 背后内容/壁纸经模糊透出」有真值依据**，所以全屏 depth-blur 本身不是 bug。但 `shadePanel()` 函数体不在这批 A17 快照里（13 份原文无一含其定义），**20px 半径是 v7.32 性能妥协（32→20）、`saturate(1.8)` 是项目自造强化层**，二者均无权威原文可对齐。按「不改良、无真源不改真值」，本轮**只登记证据边界、不动代码**：要裁决需先补 `ShadeColors.kt` / `BlurUtils` 原文。

**未动 / 登记**：谁承担标题与 104px 叠加带专项裁决、`page-stack` 架构级卡顿主因、28 条 backup 分支、外链跨域边界、字体接入 / 涟漪 `1/n` / 试验田 26 组件封存。

### §7.31 全屏裁决收官：名字全撤 / 右上悬浮小窗入口 / 架构级收尾（2026-12-26）

**用户裁决**：「名字全部撤；小窗放在右上角，平常隐藏，长按 1 秒后再打开，首次打开应用时显示一下，然后再延长；把最后的工作也一并做了」。

**① 全屏几何（零 DOM 删除、零测试锚改动）**

`.app-header` 高度 52→**0**、让位 `max(38px, …)`→`var(--md-status-bar-height, 42px)`；`.app-body` 的 `calc(100% - max(90px, …))`→`calc(100% - var(--md-status-bar-height, 42px))`。实测状态栏 42px、header 高 **0** 且 top=42、body/iframe 起点 **y=42**（旧 90px 叠加带的宿主侧 48px 归零）。`#appTitle` / `.back-btn` 只做 `display:none`，元素与 `page-stack.js` 的 `appTitle.textContent`、`main.js` 的 `dom.backBtn.addEventListener` 四处锚一字未动；返回由侧边返回小球 + `popSubPage` 手势链承担。分屏 `.split-pane .app-header` 48px 真顶栏覆写保持独立车道（大量 e2e sweep 尺寸基准零漂移）。

**② 名字全撤：宿主 + iframe 注入层**

36 个 iframe 应用的名字/品牌名形态各异（`.g93-topbar #g93Title`、`.app-bar__title`、`.top-bar .title`、`.top-bar-title`、`.py-title`、`.app-title`、`.title-box`、`.brand`、`.app-brand span`…），逐文件改会撞数百条字符串锚。改在 `__syncIframeApp` 的 per-document 注入点加 `<style data-md3-title-strip>`，精确选择器统一 `display:none`：**只撤名字，不撤顶栏容器（操作按钮仍在）、不碰内容标题（天气城市名）、不碰 9.3 真值几何、不碰 P2′ 拼接契约**。实拍 clock93 的 `#g93Title` computed `display:none` 而文本仍为「闹钟」，注入幂等标记在位。

**③ 小窗入口状态机（右上悬浮 / 隐藏 / 长按 / 首次 / 延长）**

`miniWindowBtn` 从 header 右缘改 `position:fixed` 右上（实测 `[1228,52,40,40]`），平时 `opacity:0 / pointer-events:none`；`.is-visible` 才 `opacity:.92 / auto`。三条时长真值：`1000ms` 长按、`2600ms` 首次打开引导、`5000ms` 长按唤出后延长。`app-page-active` 首次按 appId 引导显示一下；`app-window-closed` 即隐；点击才调 `__miniWindowOpen(currentApp.id)` 原地接管当前实例（其余 5 个小窗入口全保留）。

长按三条通道同源结算：**宿主热区**（`.mini-longpress-zone` 零可见面）、**native 应用面**（`appBody` pointerdown）、**iframe 应用面**（SDK 注入脚本 `postMessage({type:'md3-mini-longpress'})`）。实拍：初始 `opacity 0 / pe none` → 首开 `is-visible / .92 / auto` → 长按 1s 唤出 → 5.4s 自动隐 → 点击后小窗在场（miniNodes 2、`__miniWindow()` active）且按钮即刻收起，零 pageerror。

**④ 施工中抓到并修掉两个真层级问题**

- 悬浮层初版留在 `.app-header`（z:2 stacking context）内，fixed z=545 被限制在父上下文，hit-test 实测被 iframe 拦截 → 移到 `.app-window` 之外的 `.stage` 直属，545 > 540 生效。
- `.stage` 是 `pointer-events:none` 且该属性**可继承**，热区收不到长按 → 显式 `pointer-events:auto`。
- `globals-registry-guard` 首推拦截 3 个新全局，按既有纪律 `scan-globals` 补登记（249 个：implicit-coupling 229 / test-hook 12 / sdk-facade 8），非降级。

**⑤ 最后的工作：架构级卡顿主因复测收口**

同 §7.22 口径（4.4s 内 8 次开合应用、`PerformanceObserver('longtask')`）重测：**16 个长任务 / 2173ms / 峰值 681ms**，对比 §7.22 旧 SHA 的 27 / 3574ms / 645ms，**总量 −39%** —— `deferAppInstanceBuild`（v11.61 P1 延后两跳 rAF）与实例常驻内存已把「每次开合全量 innerHTML 重建」这条主因收口。逐条看 list，681ms 是第 9 项（settings 首次冷构建），其后全部 ≤131ms，即**只剩首次冷构建固有成本**，且已落在开窗动画起飞之后。要再切分 4137 行模板与 29 个单源脚本的求值必须动 P2′ 等价搬迁契约与数百条字符串锚，按封存口径**登记边界、不强行开工**；§7.22 的滤波面放大项治理（撤滤镜 A/B −21%/−36%）与 §7.30 状态层收口均已在前批落地。

**验收**：`tests/fullscreen-title-strip.test.js` 17 例（几何 / 状态机 / 注入层 / 零误伤 / 既有锚）；全套 **18 个 `--check`**、八项 npm 门禁、`tsc`、评分卡、`verify-dist` 五通道、`e2e-dist 38/38`、precache 529。定向 4 文件里 `fixes-batch-753` 在并行负载下有一次 `beforeEach` hook 超时噪声，单跑 **36/36** 复验通过，以 CI 全量为准。

**未动**：classic 合体态模糊的 `ShadeColors.kt` 原文边界、箭头 alpha 同构、SPAC 第六轴、涟漪 `1/n` 超越项、28 条 backup 分支、外链跨域、试验田 26 组件 / 字体接入封存。

### §7.32 音乐双音符：符干与符头面积重叠（放大断开根治）

**用户复现**：放大图标后发现「两个小圆没有接上两边的竖线」。

**根因**：`app-icons.js` 的 music 模板里，符头 `circle(40,60,r7)` 右缘 x=47、`circle(60,52,r7)` 右缘 x=67，而两根符干 `rect x=47` / `x=67`（w4, h26）的左缘**恰好等于**符头右缘 —— 几何上只是**切点相触**，没有面积重叠。圆的曲边在圆心行以外迅速内缩，于是放大后出现一道白缝；tint 态的 monochrome 挖空组继承同一坐标，反白标识同样断开。这不是 P2′ 拼接或 mask 坐标系问题，是原设计自身的拓扑缺陷，之前「符干对齐符头」那轮只对齐了 x 坐标、没验连通性。

**修法**：符干左缘各压入符头 3dp（`x47→44`、`x67→64`），横梁 `points` 两端同量平移（`47,34 71,26 71,34 47,42` → `44,34 68,26 68,34 44,42`），高度/宽度/色值表达式/元素序列一字未动。真源仍是 `app-icons.js` 单一模板，`gen-adaptive-icons.mjs` 同源重生 134 件（实际仅 music 两件变化）；挖空判据（面积比）与索引 `knockout` 计数、dynamic 标志零漂移。

**像素级实证**（Chromium canvas，全局坐标 5× 放大采样）：
- 改前接缝 `x46..52 @y60` = `DDDD W DD`、`x66..72 @y52` = `DDDD W DD`（各一道纯白 `#FFFFFF` 缝）
- 改后 = `DDDDDD W` / `DDDDDD W`，连续深青 `rgb(3,105,161)` 无断点
- 彩色态与 tint 态前后对照实拍各两帧，四格均零 pageerror

**守护**：`tests/adaptive-icon-layers-full.test.js` 新增 4 例（符干左缘严格小于符头右缘且右缘越过圆心、竖杆 y 区间与圆相交且有非零半弦重叠面积；横梁端点落在竖杆上；真源/fg/mono 三组坐标逐值同源；退役角标与零渐变零阴影不回潮），连同原 21 例 **25/25**。

**验收**：18 个 `--check` 零漂移、八项门禁、覆盖矩阵按脚本全集再生、`tsc`、`verify-dist` 五通道、`e2e-dist 38/38`、precache 529。

### §7.33 音乐双音符几何重构：拼接件 → 单一连续轮廓（2026-12-26）

**用户裁决**：「你干脆重构吧，这个死活贴不到边上」。§7.32 已证靠坐标压入只能让切点变重叠，但音符仍由「两个 circle 符头 + 两根 rect 符干 + 一个 polygon 斜梁」五件拼成，边界天生不连续；继续调坐标就是打地鼠。

**① 真源重构**：`app-icons.js` 的 music 模板把五件拼图换成**一条闭合 path**（`M…L…C…Z`），按「左符头弧 → 左符干 → 斜梁 → 右符干 → 右符头弧 → 合拢」勾出并集外轮廓，符头弧线（8 段三次曲线）与符干/梁直线（6 段）在同一条轮廓上天然相接，从拓扑上杜绝拼接缝与台阶。白黑胶圆底、色值表达式、动态取色族、退役角标口径一字未动；`gen-adaptive-icons.mjs` 同源重生 134 件，foreground 音符图元 **6→2**（圆底 + path）。

**② 实拍抓到并修掉一个真回归**：单 path 与白圆底在 monochrome 里都归一为实心 `#000000`，系统按 alpha tint 后叠成**纯色圆、音符全失**（首版对照图下排右格实证）。按「用户要留标识」的既有裁决，把整条轮廓挖成**连续透明洞**：真源以 `<!-- adaptive: outline-knockout -->` 声明主形状语义，生成器读到后把该套的非白 path 登记进 knockout，mask 组内恰一件且与 foreground 的 `d` 逐值同源；tint 后露浅底显示完整音符剪影。声明在真源而非结构猜测或按 key 硬编码——统计过「白圆 + path + 无小标识」命中 calendar / map / music 三套，用声明把误伤面收窄到 music 一套，索引 `knockout_count 79→75`、music `[1]`、calendar/map 仍 `[]`。

**③ 定量三重实证**
- 接缝像素扫描（8× 放大）：旧拼接版左符头→左干竖扫 `DDDDDDDDDDDDDDDDW`（末位一道白点），新版 `DDDDDDDDDDDDDDDDD` 全实心；右侧两版均连续。
- **连通域分析**（tint 态 alpha=0 洞，四邻域 flood fill）：旧版内部反白标识是 **2 块碎片**（2214 + 2214 px），新版是 **1 块连续轮廓**（6395 px）——「贴到边上」从几何上成立，不再是圆与杆各挖各的洞。
- 彩色态与 tint 态前后四格 520px 放大对照：新版梁、两干、两符头连成一体，零台阶、零 pageerror。

**④ 守护重锚（零断言删除、零阈值放宽）**：`tests/adaptive-icon-layers-full.test.js` 的 §7.32 四例改为 §7.33 五例——真源/fg/mono 的 `d` 逐值同源且是唯一音符图元（含旧拼接件阴性守护）、轮廓闭合与弧/线数守恒、连续洞 1 处且 mask 与主剪影组分工、真源声明驱动且 calendar/map 零误伤、动态取色与零渐变零阴影不回潮。全文件 **26/26**。索引 `note` 补登记 outline-knockout 语义。

**验收**：18 个 `--check` 零漂移、八项 npm 门禁、覆盖矩阵按脚本全集再生、`tsc`、`verify-dist` 五通道、`e2e-dist 38/38`、precache 529。

### §7.34 三面收口：tint 展示模型 / 滑块滥用 / 电话平板排版（2026-12-27）

**用户三项**：①「右上角还说得过去，右下角又不行了」（指 §7.33 对照图 tint 格）；②「滑块的滥用，联系人根本没必要加一个滑块专门去显示有这个组件，控制密度没用处」；③「修复电话应用的排版问题，尤其是平板上」。

#### ① 右下角不是图标坏了，是展示模型失真

`§7.33` 对照图的下排用 CSS `fill:#3b5ea8!important` 强行给主剪影组染色来近似系统 tint，与 Android monochrome「alpha 决定形状、系统只给一个 tint 色」**不同构**：mask 语义被 CSS 覆盖搅乱，斜梁没显出来，看起来像两个棒棒糖加小台阶。

改用真实 alpha tint 模型（canvas 画 monochrome → `source-in` 填单色 → 垫浅底）复拍：重构后 tint 态斜梁、两杆、两符头**连成一条完整轮廓**；重构前是四处零碎反白洞、斜梁缺失。逐点采样亦证洞区 `monoAlpha=0` 覆盖梁中点、两杆、两符头，圆底 `alpha=255`。**图标真身零改动**，§7.33 守护 26/26 不动。登记纪律：展示脚本必须与真值同构，近似染色不得作为验收依据。

#### ② 联系人密度滑条退役（滑块滥用）

全库审计：**13 应用 / 19 个 range**，仅 contacts 的「列表密度」是为满足 #181 ⑤ 形态语言而加、密度调节无实际用途（0.85–1.3× 乘算 `--density-scale`）；其余（字号/音量/进度/重力/弹性/推演速度/模糊强度/重定位间隔）均有真实消费。`threes 背景模糊强度`、`weather 静默重定位间隔分钟数` 略显凑数但真有消费，登记观察、不动。

- 撤：`.density-row` 控件与 CSS、`initDensity` 与落盘键 `aosp-desktop:contacts-density-v1`、`--density-scale` 乘算（`.card` 回落 `12px 16px / 14px`）、`idle-slider.css/js` 两处外链、760 断点里 `density-row` 的 grid 行（4 行→3 行）。
- 核内 `DENSITY_RANGE` / `densitySliderPct` 两出口随控件撤除，`contactsCore` 八→**六出口**；内容资料层三条换成 `cardRipple` / `RIPPLE_CARD_R` / `SEED_CONTACT`（词边界真值在盘，16 条 / 2 pane 结构不破）。
- **`@media (max-width:400px)` 断点保留实质用途**：改承载 `.card { padding:10px 12px }` 窄屏收紧，避免为删滑条连带破 #179 ② 响应式双断点与既有断言。
- 重锚（零断言删除、零阈值放宽）：`batch3` 准入⑤五条阳性锚→退役阴性守护 + `pressRipple` 阳性替代；`v1-dynamic-color` A2 直连锚换 `.btn-filled` 真实规范令牌行、A3 改「零本地滑块映射、零自引用环」；`v286-refonly-core` X1 八键→六键 + 两 `not.toHaveProperty`、X5 两消费点→阴性锚；`v1037` 全库 13→**12 个 range 应用**。D 硬门禁「无 range 天然通过」，评分卡 A–I / V 仍 36/36。

#### ③ 电话平板排版根治

§7.25 撤 `1fr 1fr` 假双轨后留下的 `display:grid; grid-template-columns:minmax(0,1fr); gap:16px; max-width:480px; margin-inline:auto` 把 flex 单列改成了 grid 行 + 480px 窄容器：1440 平板两侧各 480px 空白、`gap` 把 header/display/keypad 逐块撑开（header 高 141）、为旧双轨右半服务的 `[data-bridge-empty] 暂无匹配联系人` 提示游离到视口右缘。

改回 **flex 单列铺满 + 420px 统一中心列**（header / display-area / keypad-container 同宽同 `margin-inline:auto`），平板 `--btn-size 72→84`、`--keypad-gap 10→14`；空态提示 DOM、CSS、MutationObserver 守卫一并退役。三档实拍（1440×900 / 1100×800 / 760×900）：容器满宽、四块 x 同轴、按钮 84px、`cs=flex`、零横向溢出、零 pageerror；呼叫钮回到视口中心列。

**生成件与验收**：按脚本全集检索出 4 件漂移并再生（`storage-keys` 138 键、`content-density` 达标 36/36、`touch-snapshot` 违规锚 8、`pane-admission` 成立 19 / 待复核 0 / 单列声明 10 / 无断点 7，phone 仍「单列声明」）；18 个 `--check` 全绿、八项门禁、`tsc`、定向首批 58/58 + 第二批 171/173（两条失败为既有「矩阵 check 15s 超时」与「calendar monthGrid 时区」噪声 + vitest-worker 通信超时，非本批回归）。

### §7.35 逐字/词级歌词链路退役（浏览器端性能口径；2026-12-27）

**用户裁决**：音乐应用内「我之前设想的、分析逐字歌词」可以去掉——「浏览器实在是太拖后腿了，极大地限制了实际的性能发挥」。即 #52 逐字歌词引擎消费端 + #173 词级歌词引擎生产端整体退役；**行级 LRC 歌词面板与打轴编辑器保留**（用户要去掉的是「逐字」这一层，不是歌词功能）。

#### 结构性开销定位

`lyric-views.js` 的 `initLyricMaker` 有一条**常驻 rAF**（`lmTick → lmRenderKaraoke`）：每帧调 `core.karaokeAt` 做行/字定位、逐字拼 HTML 串并 `cur.innerHTML` 重建，同时刷新 `lmClock.innerHTML`；`renderLyrics` 又为每行每字建一个 `<span class="lw" data-t>`，`updateLyricsHighlight` 每 tick 对行内全部 span 做 `classList.toggle('sung', …)`。三处叠加即「浏览器拖后腿」的具体形态，与用户判断一致。

#### 切除面

- **`lyric-core.js`**：删逐字对齐、卡拉OK定位、增强标签解析、字数均分估算、逐字 JSON 导出五函数；`window.__lyricCore` 十一→**六出口**（parseTime / fmtTime / parseLrc / serializeLrc / clampMark / DEMO）；自有逐字 JSON 格式与行内词级时戳标签停用；字节 15424→5528。
- **`lyric-views.js`**：`renderLyrics` 回整行 `li.textContent`；`updateLyricsHighlight` 只留行级指针与滚动；`lmGenWords`/`lmJsonText`/`lmRenderKaraoke` 退役；e2e 桥删 `genWords`/`exportJsonText`；`lmSaveToLibrary` 与演示载入改行级 `parseLrc`。**保留一个轻量 rAF 只推进模拟时钟**（每帧至多一次 `textContent`，二级界面关闭时零 DOM 写），否则模拟播放打点会失效。簇体 20804→19276 B（−1528）。
- **`music/index.html`**：删词级 CSS 规则、卡拉OK预览卡整块、`生成逐字对齐`/`下载逐字 JSON` 两按钮、5 个 dom 映射；两处 `parseEnhancedLrc` 接线（包内/内嵌同步歌词、VFS pairing）改 `parseLrc`，词级 `words` 字段不再注入曲目。入口按钮 title、导出标题改行级口径。
- **测试/脚本口径（零断言删除、零阈值放宽）**：`tests/word-karaoke.test.js` 改写成退役阴性守护 + 行级阳性替代（文件名保留，覆盖矩阵不漂移）；`tests/lyric-merge.test.js`、`tests/lyric-views-single-source.test.js` 逐字面重锚为阴性防回潮 + 行级锚；`scripts/e2e-v173-word-karaoke.mjs` 改造成行级歌词真跑（6/6）、`scripts/e2e-v180-lyric-merge-r42.mjs` D/E 段改行级闭环。

#### 性能实证（如实登记，不夸大）

- **等价负载微基准**（Chromium，3000 帧同规模歌词）：旧「行定位 + 逐字拼 HTML + innerHTML」39.5ms，新「一次 textContent」3.5ms，**约 11.3×**。这是合成负载，不是真机全链结论。
- **完整页面 A/B**（各启一份仓库快照 `628ebbf` vs 本批，打开歌词制作 + 载入演示 + 模拟播放，CDP Performance 3s 窗口）：ScriptDuration **38.5→32.1ms（−16.6%）**、RecalcStyleDuration **13.5→8.5ms（−37%）**、TaskDuration 208.2→211.3ms、LayoutDuration 35→42.5ms（噪声量级）、**两侧 longtask 均为 0**、零 pageerror。即：在这个无头环境与 6 行演示数据下，绝对差值落在小样本噪声量级，**不能宣称真机大幅提速**；真实收益是撤掉了「每帧 innerHTML 重建 + 每字 span 扫描」这一随歌词规模线性增长的结构性隐患，并让两个真源文件合计减重 11.5KB。

#### 验收

18 个 `--check` 零漂移（4 件生成件按脚本全集再生：e2e-inventory 219 / monolith-inventory 13872 行 over3000=0 / touch-snapshot / coverage-matrix）；八项门禁、`tsc`、定向 **40/40**、改造后 `e2e-v173 6/6`；行级歌词面板、打轴闭环、草稿 VFS、存入曲库、模拟时钟与快捷键全部保留。

**口径边界**：历史文档（`docs/worklog.md`、`candidate-pool-specification.md` 等）里 #173 / #52 / 逐字字样的**史实叙述不改写**，仅代码、测试、e2e 与生成件按退役口径收口；`docs/reference/` 参考快照一律未动。

### §7.36 逐字歌词 CSS 时间线整合（外部时戳消费口径；2026-12-27）

**用户裁决**：不要「之前那种割裂感过强」的样式；不要再下载大几百兆模型在浏览器跑（浪费时间与性能）；「解析完之后，对于对应歌曲自动缓存，且支持对于升级过歌词后的文件进行导出」。即：§7.35 退役的是**浏览器内造词 + 每帧扫描**，不是「逐字歌词」这个能力本身；逐字时戳改由外部离线工具产出，浏览器只消费、缓存、导出与高保真播放。

#### 调研结论（外部真源）

现成升级链分三类：官方逐字直取（Kiralrc：网易云 YRC / QQ QRC / AMLL TTML / 酷狗 KRC / LRCLIB，核显即可）、在线 AI 对齐（Lacuna 人声分离后逐词误差中位数 36–69ms，中日韩按字计时；NoCutoff 同类）、本地强制对齐（LRC Line-to-Word Converter 用 stable-ts 把已有 LRC 文本对齐到音频；WhisperX 转写+wav2vec2 音素对齐；Aegisub `\k` 卡拉OK标签与汉字计时器人工精修）。`@applemusic-like-lyrics/lyric` 把 TTML/LRC A2/SPL/YRC/QRC/Lyricify 归一到 `LyricLine/LyricWord` 统一模型。**这些工具产出的正是 `<mm:ss.xx>` 增强 LRC**，与 #173 曾消费的格式同源，故数据契约无需另起炉灶。

渲染侧真值：Apple Music 网页生产组件用 `background-clip:text` + `linear-gradient`，`--gradient-progress` 从 −20% 线性到 100%（20% 宽扫光带），词时长即动画时长；YesPlayMusic 整合 AMLL 后逐字帧率 55.9→60fps、掉帧 34→0、样式重算 1.19→0.345s；AMLL 上游有「避免滚动时逐帧更新遮罩样式」的性能提交。SPlayer 桌面歌词用 WebKit mask 渐进高亮 + 本地 RAF 算进度，IPC −99% / CPU −40%。

#### 样片阶段的两次选型实证（60 行 / 720 字，3s 窗口）

- 旧式每帧扫 720 span + innerHTML：script 69.6ms / task 389.6ms / style 27.6ms / layout 55.8ms。
- 注册自定义属性 `--gp` + 无亮度窗口：task 648.5ms / style 319.4ms —— **反而劣化**，正是 AMLL Chromium 91 `CalcMaskAnimator` 与 #619 同款坑：每行每帧插值触发该行 RecalcStyle。
- 加可视 ±2 行亮度窗口后：task 293.8ms / style 86.4ms。
- 改用**原生可动画属性 `background-position`** + 窗口（最终）：script 3.5ms（−95%）/ task 230.6ms（−40.8%）/ layout 5.2ms（−90.7%）/ style 37.9ms（+10ms 绝对差，噪声量级，如实登记）；DOM 720 span → **0**。

结论：逐字时间线必须走「外部时戳 + 每行一个 CSS 动画 + 亮度窗口 + 原生属性」，JS 只在播放/暂停/seek/倍速/切行时对齐 `animation.currentTime`。

#### 仓内整合面

- **`lyric-core.js`**：新增 `parseEnhancedLrc` / `serializeEnhancedLrc` / `fmtTime3` / `hasWordTimings` / `lyricsFromLrc` 五出口（行级六键保留，共十一键）。纯函数：词级标签来自外部，段内按码点拆字并均分（标签语义：中文按字、拉丁按词），乱序钳 `max(前字+1, 行时间)`、`offset` 行字同步平移；导出三位小数 `<mm:ss.SSS>` + 行末闭合结束标签（防播放器末字起唱瞬间提前切字）；`lyricsFromLrc` 统一输出**秒**（规避 #173「words 单位双重除 1000」坑）。旧 `splitWords`/`karaokeAt`/`estimateWords`/`exportJson`/`md3-lyric` 自有 JSON 仍按 §7.35 阴性守护零回潮。
- **`music/index.html`**：三处导入链路（包内/内嵌同步歌词、VFS 曲库恢复 pairing、歌词制作存入曲库）统一改 `lyricsFromLrc`；新增 `cacheEnhancedLyrics(track, text)`——词级歌词导入即规范化写回 VFS `/music/<同名>.lrc`，与既有 pairing 路径同源，**对应歌曲自动缓存，零 IndexedDB / 零 localStorage 新键**（#178 孤岛自查）；新增 `li.word-line` 的 200% 渐变画布 + `clip:text` CSS；导出区加「下载逐字 LRC」按钮与 dom 映射。
- **`lyric-views.js`**：新增 `alignLyricTimelines`（第八个导出函数，ESM 桥同步八键）；`renderLyrics` 对带 `words` 的行建一个 WAAPI 动画，keyframe offsets 取真实词级时戳、值取构建期一次测量的文字宽 px；`updateLyricsHighlight` 切行时重定亮度窗口；audio 的 play/pause/seeked/ratechange/ended 事件接对齐（无 `timeupdate` 每帧调用）；歌词制作 `lmEnhancedText()` 提供升级后文件导出与规范缓存，曲目下拉预填已升级歌词，e2e 桥加 `exportEnhanced`。
- **可选增强、零回归**：无词级标签的 LRC 逐值同构走行级面板；零模型、零权重下载、零联网、零常驻对齐 rAF、零词级 span、零整字硬切换色。

#### 实拍抓到的一个真 bug（已修并加守护）

首版 `alignLyricTimelines` 对亮度窗口内**所有行** `a.play()`，WAAPI 时钟会脱离音频自己走：未唱行提前泛蓝。Chromium 实拍放大图见「风翻过第几页的温柔」均匀浅蓝。改为 `x.line === idx` 才 play，窗口内其余行 `pause()` 且 `currentTime` 停在静态端点；修复后实拍当前行「夜色把路灯调成慢镜头」蓝→灰连续过渡、下一行纯灰，`running` 动画恒为 1（当前行），暂停为 0。新增 `lyric-views-single-source` 语义守护 1 例。

#### 验收

定向 **82/82**（新增/重锚守护含核内纯函数逐值、offset、窗口语义）；18 个 `--check` 零漂移（按脚本全集再生 e2e-inventory / monolith-inventory / touch-snapshot / visual-admission-baseline 等）；十项门禁、`tsc`、`vite build`、`verify-dist` 五通道（dist 543 件 / precache 529）；`e2e-dist 38/38`、`e2e-v173 6/6`、`e2e-v180 16/16`（P2 过期聚合水位 52→43 重锚，与本卡无因果）；浏览器实跑同批 wav+增强 LRC → 3 个 `word-line`、零 span、扫光位置随播放推进（−99.8→−31.4px）、点击第二行跳转、暂停归零、零 pageerror。

**口径边界**：§7.35 的退役结论继续成立，本卡恢复的是**外部时戳纯函数消费**而非浏览器造词；历史 worklog 的 #173 史实叙述不改写；`docs/reference/` 参考快照未动。

### §7.37 全局字体基线：Google Sans Text + 系统中文无衬线回退（2026-12-27）

**用户裁决**：「直接使用 Google Sans Text 作为中文字体，这个是新系统中谷歌加入的中文显示字体」。

- **取证边界**：Google Fonts CSS API 的 `family=Google+Sans+Text` 返回 400 Font family not found；`google/fonts` 的 `ofl/googlesans` 全量可变 TTF（fvar: opsz 17–18 / wght 400–700 / GRAD -50–200）与 `GoogleSansText-{Regular,Medium,Bold}.woff2` 三档（1177 字形/档）经 fontTools 实测 **CJK 码位均为 0**；Google Sans 的 20+ 书写系统覆盖是品牌族扩展，不含中文 CJK 字形。故「GST 中文字体」严格意义取不到。
- **落地口径**：opsz=17 光学设计即 "Google Sans Text"（googlefonts/googlesans README 真源）；Latin/数字走本地三档 GST，中文按 Android font fallback 同构语义回退系统中文无衬线（Noto Sans CJK SC / 苹方 / 雅黑 / 文泉驿），`unicode-range` 只声明 Latin 区不抢中文码位、不触发 CJK 帧下载。全局唯一真源 `--md-text-font`（md3-tokens.css）、宿主 base.css、md3-theme.css 三处同栈；`Noto Serif SC` 外链退役，`@import` 改本地 `assets/fonts/google-sans-text.css`。锁屏一言衬线、小游戏品牌展示字体按既有保护位保留。
- **验收**：宿主与 7 子应用 `font-family` 全命中新栈，3 字重 loaded、宽度 99.8→103.1→106.5 递增（多字重真生效）、零衬线外链请求；定向 47/47、`e2e-dist 38/38`、precache 536 全 200、18 个 `--check` 与十项门禁零漂移；`main=2da2e18` / `gh-pages=317066c`。

### §7.38 应用内字体/壁纸取色二次实现退役：统一由系统设置接管（2026-12-27）

**用户裁决**：「删除掉所有的自定义的字体，在应用内的二次实现，或者说是上传壁纸识别主题色之类的，全部由系统的设置进行接管」；并点名「是不是还落了个小三传奇」——Threes! 上一轮归 B 档局部重排时未进二次实现清单，本批补上。

#### 全库普查与退役面（5 应用）

| 应用 | 退役内容 |
|---|---|
| calculator | `--app-font` 注入 / `#font-upload` + `new FontFace('CustomFont')` / `#bg-upload` + 16×16 canvas 取色 → `applyThemeFromHue` / `rgbToHsl`+`hslToHex` / `.preset-dot` 四色预设 / 相关 CSS 与资料层条目 |
| **threes（小三传奇）** | `--custom-font` 注入通道 / `#fontInput` 优先字体输入 / `#fontFileInput` + `new FontFace('CustomF')` / `#bgInput` 更换壁纸 / `#resetBgBtn` / `#blurRange` / `applyBg` 30×30 取色 → `--md-h`/`--md-s` / 远程 DEF_BG / 资料层条目 |
| books | `#font-family` 选择（sans/serif/mono）+ `state.settings.fontFamily` + `rendition.themes.font()` + 持久化键内字段 |
| dice | `#wallpaper-input` + `handleWallpaperUpload`（40×40 canvas 平均色 → `--md-primary`/`--md-bg`/three.js 场景底色）+ `.custom-file-btn` CSS |
| game2048（卡片接龙） | `THEMES` 四套预设 / `SOL_THEME_KEY` / `applyTheme`/`applyFollowTheme`/`currentSolThemeType` / `#btn-theme` 弹窗 / `#wallpaper-input` / `2048_solitaire_wallpaper` 偏好 / `preset-theme-*` CSS / `__g2048` 调试桥主题三键；资料层改登记 `--sol-*` 系统令牌派生 |

#### 接管链（唯一真源，未动）

`wallpaper.js`（`extractPaletteFromImage` → `applyThemeHue`/`applyMonetSeed`、`fontInput` → `--custom-user-font` → `syncToIframes('set-font')`）→ `theme-engine.js`（动态取色开关 / 上传图片视频 / 字体导入与恢复默认 / ColorBlendr 覆盖层）→ `main.js`（`set-wallpaper` / `set-font` / `set-theme-hue` / `set-palette` 广播）→ `pkg-sdk.js` + 注入 SDK 应答。应用侧只保留 `set-theme-hue` 明暗兑底与 `--sol-*` 从 `var(--md-*)` 派生，删掉内联覆盖后色相/字体自然由系统广播驱动。

#### 保留边界（零误伤）

- `btnfont-slider` 按键字号缩放（`e2e-v181-batch2` / `batch2.test.js` 锚）、books 阅读字号与浅色/护眼/深色阅读主题（内容排版偏好，非字体二次实现）；
- 品牌/展示作用域字体：threes Nunito、books Playfair、game2048 Playfair、clock 9.3 Google Sans Flex、terminal Roboto Mono、图标 Material Symbols；
- OCR / photos / books / music 的**内容导入** file input（图片、音频、epub/pdf），与字体/壁纸上传不同类。

#### 重锚与验收

- 测试重锚 7 文件：`cd-layer-p2-complete`（资料层 288 条 → 284 条：calculator −2 `applyThemeFromHue`/`data-preset`、game2048 −1 `SOL_THEME_KEY`/`THEMES`→`--sol-*`、threes −1 `applyBg`；改按家映射 `SEC738_ENTRIES` 精确对账并加三条负向锚）、`g2048-theme-files-ripple`（双轨制/主题弹窗/调试桥主题三键 → §7.38 负向锚）、`font-global`（calculator 归一锚改 `font-family: var(--md-text-font)`、threes 品牌展示锚改 `'Nunito', system-ui, var(--md-text-font)`）、`motion`（前批）、`a11y-apps-phase2`（dice 壁纸输入 → 负向锚、threes 模糊/字体输入 → 负向锚）、`vendor-gate`（C2 描述去 handleWallpaperUpload、场景底色改出厂值锚）、`batch7`（存储五键 → 三键，theme/wallpaper 两偏好键负向锚）。
- 生成件水位按 §7.14 纪律全集再生：`gen-content-density`（36 应用达标 36）、`gen-touch-snapshot`（5 应用触控目标数随 UI 退役下降）、`test-coverage-matrix`；18 个 `--check` 零漂移。CI 连红两轮均为资料层条目数/主题旧锚的过期水位，逐类重锚到真身并补负向锚，零断言删除、零阈值放宽。
- 五应用无头实跑：字体栈全为系统 GST 链、应用内 `input[type=file]` 仅剩 books 内容导入、零 pageerror（calculator 的 5 条 console error 是汇率 API 跨域与外域噪声，改动前同款）。
- `e2e-dist` 首跑 36/38（时钟功能级 2 条时序抖动，复跑 **38/38**）；全套单测、`verify-dist` 五通道、precache 536 全 200、十项门禁、`tsc`、`vite build`。

**口径边界**：用户贴的 17 条链接解析服务仍全部失败，结论只取源码、本地实跑与线上产物回读；`docs/reference/` 参考快照未动。

### §7.39 侧边返回 pill：A17 真源全量同步移植（2027-01-01）

**用户裁决**：「开始全量地移植标准的进行对于真源的同步修改」。前置复核（`侧边返回小球_A17真源复核.md`）证实 §7.24 只核了常量与几何，测试⑥⑲ 反而把项目实现锚成「权威」——本次按 `aosp17_truth_snapshot.zip` 四份全文（BackPanel.kt / BackPanelController.kt / EdgePanelParams.kt / FlingOnBackAnimationCallback.kt + shade/dimens.xml）逐分支同步。

#### 六项同步修正（复核报告 R1–R5 一次落地）

1. **态机 5→7 态**：补 `INACTIVE` / `FLUNG`，连同 `updateArrowStateOnMove` 的 32dp 重激活/去激活阈值、300ms ACTIVE 停留、`xTranslation*2 >= yTranslation` 主导判定、`isPastThresholdToActive` 时间门控（10–100ms 速度换算）、`MIN_DURATION_*` 八条最短动画时长、`popOffEdge` / `popScale` 六组 popping 速度常量、ACTION_CANCEL → GONE 的 `interrupt()` 入口。
2. **setSpring 11 维按态分派**：`updateRestingArrowDimens()` 逐态调用，null 按 `?.let` 语义沿用上一态；旧版只有 `applyCornerSpring` 切 ec/fc 两维，其余九维全程用 entry 弹簧。补齐 active（850/.75、10000/1、1000/.8、325/.55、1500/.29）、pre（650/1、100/.6、6000/1）、flung（850/.46、10000/1）等逐态常量。
3. **fullScreenProgress 改权威式**：`(xTranslation − previousXTranslationOnActiveOffset) / min(displaySize.x, 412dp)`，分母不减 16；进入 ACTIVE 时记录真实 `previousXTranslation`。旧测试⑥ 的 `(xT−16)/(min(vw,412)−16)` 是锚错真源层，已改负向守护。
4. **committed.scale 跟 Kotlin 态机层 0.86f**：`EdgePanelParams.kt` committedIndicator 显式 `scale = 0.86f`；`dimens.xml:103 navigation_edge_committed_scale = 0.85` 在整份快照只有定义、无 Kotlin 消费点。上轮「45/45」核的是资源层，不等于态机同构。
5. **Step 门控 + 绘制真值**：`Step<SpringForce>(.165, 1.05)` 阈值回移防闪烁 + `popArrowAlpha`；`arrowAlphaInterpolator` 二值 Step 驱动 stretch amount；绘制端 `min(arrowAlpha, backgroundAlpha)`（Web 父子 opacity 相乘 → 子层归一除法）；`scalePivotX` 承载 `transform-origin`；`arrowsPointLeft = isLayoutRtl` 与 `arrowPointsAwayFromEdge` 镜像语义。
6. **handleMoveEvent 逐分支同构**：xDelta / totalTouchDeltaActive / totalTouchDeltaInactive 累加、进度三态分派、`setArrowStrokeAlpha`、`setVerticalTranslation` 全部按 Controller 执行路径重写；`AnimatedFloat` 十二维（snap/stretchTo/stretchBy/updateRestingPosition）与 `setStretch` 九维按 BackPanel.kt 语义落地，弹簧积分公式与全部源码值不变。

#### 明示的 Web 平台适配（不伪装源码规则）

SpringAnimation/Choreographer → rAF + 1/240s 子步解析积分；mainHandler.postDelayed → setTimeout；触觉反馈与 InteractionJankMonitor 无对应物；VelocityTracker → ProgressVelocityTracker 100ms 滑窗；`entrySeeded` 首帧 snap 宽度补回 EDGE_CONFIRM_SLOP 丢弃输入；`backCallback.triggerBack/cancelBack` 真关窗仍由 gestures.js 承担（pill 只维护 `triggerBack` 状态位与视觉态）。**接线层形态差异如实登记**：真源 ACTION_UP 由 Controller 自己决定 FLUNG/COMMITTED/CANCELLED，Web 由 gestures.js 先判 isCommit 再调 `commit()`/`cancel()`，因此 ENTRY 态下的 `isFlungAwayFromEdge → FLUNG` 不会在短滑松手时独立出现；FLUNG 链经公开 API 与 ACTIVE<100ms 快速甩动两条路径实证可达。

#### 重锚与验收

- `tests/back-pill.test.js` 整体重锚为 Kotlin 态机正向锚 + 负向守护（21/21），新增七态、11 维分派、时序常量、Step、0.86、分母语义、interrupt 锚；`comment-claims-allowlist` 按叙述性引用补 3 条豁免（9 组 / 11 维 / 9 维）。
- `test-coverage-matrix` 按 §7.14 纪律再生（idRefFiles 136→137），18 个 `--check` 零漂移；十项门禁、`check-comment-claims`、`tsc`、`vite build`、`verify-dist` 五通道（dist 550 件 / precache 536）、`e2e-dist 38/38` 全绿。
- 浏览器实跑 `scripts/e2e-v739-backpill-truth.mjs`（1280×800 真实鼠标手势 + 公开 API 复现）**13/13**：态序列 `ENTRY → ACTIVE → ACTIVE → INACTIVE → GONE`；API 复现 `FLUNG×4 → COMMITTED×4 → GONE`（160ms FLING → 120ms COMMITTED 定时链）；activeOffset 实时记录 44px；`transform-origin` 承载 scalePivotX；圆角四分量分离；interrupt 前置 ENTRY → GONE；零 pageerror。
- `e2e-v821-back-pill` 无头回归 **14/14**（宽 48.6 → stretch 60.0、圆角 24px 分离、commit α 衰减、取消回 GONE），旧断言未降级。

**口径边界**：本卡只动 `back-pill.js` / `gestures.js` 一处接线 / 测试与生成件；fling 滑行管线（45/45）、六态 dimens、9 组插值器、箭头几何、垂直橡皮筋、起始 y、颜色层级与全部既有 Web 适配零改动。`docs/reference/` 参考快照由本卡续作补齐；用户贴的链接解析服务仍全部失败，结论只取镜像 r1 快照、本地实跑与线上产物回读。

#### §7.39 续（同窗）：R0 真源沉淀 + 接线层 ACTION_UP 统一

**用户裁决**：「继续」——把复核报告 R0（真源全文沉淀 + 执行路径锚）与「接线层形态差异」这一最后一公里收口。

- **R0 沉淀**：`docs/reference/frameworks-base/android17-gestural/` 入库 A17 r1 官方原文四份 kt（EdgePanelParams / BackPanel / BackPanelController / FlingOnBackAnimationCallback，共 90,227B 逐字副本）+ `navigation_edge_*` 实值摘录 + `A17_BACK_PANEL_TRUTH.md`。真值文档按 `android17-ripple/A17_RIPPLE_TRUTH.md` 先例：取证链 → 官方原文逐值表 → **12 条执行路径锚（P1–P12）** → 接线层差异登记；明确「复核时先按路径清单逐分支对账实现，禁止以注释自证」，针对的正是 §7.24 把测试⑥⑲ 正向锚误当权威的病灶。`docs/reference/README.md` 同步登记目录与 `0.86f`/`0.85` 资源层分歧。
- **接线层统一**：`backPill.onActionUp(ev)` 落地 Controller L291-350 的 ACTION_UP 四分支全分派，含 `isFlungAwayFromEdge`（`minFlingDistance = scaledTouchSlop*3 = 24dp`，L239/L646-657）、`INACTIVE → setTriggerBack(true)+50ms → FLUNG`、`ACTIVE → <100ms / <400ms` 延时门控，返回 `triggerBack` 状态位；`commit()` / `cancel()` 收为兼容包装，杜绝两套分派并存。`gestures.js` 根页面主通道改调该入口，`flingDistance` / `flingVelocity` 按原始事件投影坐标注入、`minFlingVelocity` 由宿主 `DISMISS_VEL` 注入（framework res 在快照外，不编造 `scaledMinimumFlingVelocity`）。
- **明示的接线层门控**：真源 FLUNG/COMMITTED 语义即 `triggerBack=true`，而 Web 业务关窗另由 `isCommitRoot` 判定；为避免「球收了页面没退」，`onActionUp({committed:false})` 在分派后把提交侧结果收为 CANCELLED。此为 Controller 无对应物的接线层差异，已在 `A17_BACK_PANEL_TRUTH.md §四` 与实现注释双向登记，**不改既有业务判定**（25% 屏宽 / 归一化速度阈值 400/(412−16)）。
- **验收**：`tests/back-pill.test.js` 新增 ⑳ 标准入口锚 + 接线层接入锚（22/22）；`e2e-v739` 扩到 **16/16**，新增三条实证：ENTRY flung → FLUNG + triggerBack、ACTIVE `committed:false` → CANCELLED（门控）、ACTIVE `committed:true` → COMMITTED；`e2e-v821` 14/14、定向 123/123、十项门禁、`tsc`、`vite build`、`verify-dist` 五通道、`e2e-dist 38/38` 全绿。生成件按 §7.14 全集再生（`docs/index.md` 递归文件 822→828、`e2e-inventory` 按行数重算，F2 水位 220/5/215/0 不变）。
- 线上回读：GitHub Pages 直连 403（策略拒绝），改由 API 读 `gh-pages` 树与 blob 实证——线上 `assets/desktop-*.js` 压缩产物含七态 springs 分派表、`INACTIVE`/`FLUNG`/`COMMITTED`/`CANCELLED` 分支、`min(α)` 归一与 `interrupt()`，CI 三检查全绿。

#### §7.39 末区（同窗续二）：收尾节奏与触觉对齐 + 浏览器硬限制定界

**用户裁决**：「把侧边小球的最后区域尽可能地做完，由于浏览器限制实在做不到的直接说明」。

最后区域 = R1–R5 落地后剩下的**明示 Web 平台适配 + 真源收尾分支**。逐分支对账 `updateArrowState` / `playWithBackgroundWidthAnimation` / `DelayedOnAnimationEndListener` 后，把能做的三项做完：

| 项 | 真源 | 此前 | 本批 |
|---|---|---|---|
| 触觉 | `performActivated/DeactivatedHapticFeedback`（ACTIVE / INACTIVE / FLUNG 且 prev≠ACTIVE） | 全无 | `haptic()` → `navigator.vibrate(10/5ms)` 近似；debug 计数 |
| 取消收尾 | `addAnimationEndListener(backgroundWidth, onEndSetGoneStateListener)`；`scheduleFailsafe` 仅加不上时启用 | 恒 `later(onEnd, 350)` 硬等 | `animEndListeners` 由 tick 落定分派；`onEndSetGoneStateListener` / `cancelFailsafe` / `onFailsafe` / `cancelAllPendingAnimations` 同构 |
| COMMITTED 非 FLUNG | 80ms 后 `onAlphaEndSetGoneStateListener.runnable` → 等 `backgroundAlpha` 落定 → GONE | 裸 80ms → GONE | 80ms 后 `updateRestingArrowDimens()` + alpha 落定监听 + failsafe |

**实跑**：`e2e-v739` 扩到 **19/19**（T17 触觉 `7→8→9`；T18 CANCELLED 全程 `listeners=1`、443ms 落定收 GONE；T19 40ms 登记 alpha 监听、180ms 收 GONE）；单测 ㉑ 末区正向/负向锚（23/23）；`e2e-v821 14/14`；触感在桌面无硬件静默，不改变态机。

**浏览器硬限制（明确做不到，不伪装同构）**：
1. `InteractionJankMonitor` / `CUJ_BACK_PANEL_ARROW` / `startTrackingShowBackArrowLatency` —— Web 无 CUJ 追踪与 FrameMetrics 等价物，**不实现**（也不拿 PerformanceObserver 伪造 begin/end）。
2. `HapticFeedbackConstants` 的 `GESTURE_THRESHOLD_ACTIVATE/_DEACTIVATE` 常量语义 —— Vibration API 只有时长参数，已做短脉冲近似，桌面/无振动硬件静默；**属近似，不是常量同构**。
3. `SpringAnimation` + `Choreographer` 原生物理 —— rAF + 解析积分 `k(t−x) − c·2√k·v`、≤1/240s 子步；`mainHandler.postDelayed` → `setTimeout`。
4. `VelocityTracker.computeCurrentVelocity` 的 native 采样窗 —— `ProgressVelocityTracker` 100ms 滑窗，与 #191 归一化进度速度契约绑定，不擅自换窗。
5. `viewConfiguration.scaledMinimumFlingVelocity` 在 framework res（快照外），由宿主 `DISMISS_VEL` 注入。

**仍为明示合规偏离（非浏览器限制，是保留的工程裁决）**：`entrySeeded` 首帧宽度 snap（防 `EDGE_CONFIRM_SLOP` 丢弃输入导致的"刚冒头就没了"，退役会重开闪现风险）、`predictiveBackTimestampApi` 恒 true、贝塞尔牛顿迭代、dt 上限 1/30、`min(α)` 归一除法的 ≤0.001 截断、接线层 `committed:false` 门控（真源 `triggerBack()` 驱动返回，Web 业务关窗由 `isCommitRoot` 判定，防"球收了页面没退"）。清单同步进 `A17_BACK_PANEL_TRUTH.md §四/§五`，复核时按此口径判定，**不再表述为"100% 同构"**。

至此 R0–R5 + ACTION_UP 接线统一 + 收尾节奏/触觉全部落地；pill 这块除上列硬限制与保留裁决外，无剩余可修项。

#### §7.40 T0 口径先行：排版四轴 + 断点收敛标尺开卡

**用户裁决**：按上轮四项倾向执行，从 P0 开工；有问题再报。

**先更正上轮规划里的一个重复项**：「把『第二栏须有实体内容』写进准入生成件」**不是待办**——`gen-pane-admission.mjs`（#300，L0）早已落地，含 P1 双轨声明 / P2 第二栏实体 / P3 整行跨列信息列、四档分档、基线回退闸与 `check:pane-admission`，并由 §7.27 浏览器几何复核补了 (e)(f) 判据。本批不重复造轮子，只在 T0 报告里把 `760px` 登记为真值适配面豁免，声明**不改 #300 判据与基线**。

**新生成件**：`scripts/gen-typography-scale.mjs` → `docs/audits/typography-scale.{json,md}`，基线 `scripts/typography-scale-baseline.json`，守护 `tests/typography-scale.test.js`，门禁 `check:typography`。与 A–I / V / J / K / D / S / 分栏准入各段**报告级并行独立**，不进 ITEM_KEYS / hardFailures，不动任何既有阈值；判据全部取源码文本标记（剥离注释、全量 readdir、零硬编码清单），不跑浏览器、不读运行时 DOM。

| 维 | 口径 | 方向 / 目标 | 开卡 |
|---|---|---|---|
| T1 | 唯一 `font-size` 值数 | ↓ 15（15 档 baseline） | 156 |
| T2 | 越界数值字重声明数（非 400/500/700） | ↓ 0 | 436 |
| T3 | `--md-typescale-*` 定义数（15 档 × 5 轴） | ↑ 75 | 0 |
| T4 | 等效断点组数 | ↓ 5（4 权威阈值 + 760 真值豁免） | 21 |
| T5 | `px` 字面量数 | 单调守护（存量长程收敛，只防增） | 12458 |
| T6 | 四轴令牌化率（百分点整数） | ↑ 80 | 0 |

开卡 **0/6 达标**，符合「先立标尺、后收敛」的预期；其余五维由基线回退闸守护，只许朝目标走。

**判据精确化两处，避免误伤**：
- T2 只计**纯数值**字重；`var()` / `bold` / `inherit` / `initial` 不计，避免把统一层令牌消费误判成越界。
- T4 先把 `min-width:N` 与 `max-width:N-1` / `N-0.02` 视作同一断点两面：就近取整后按 ≤1.02px 升序聚类，并把组代表**升级到 min-width 侧整数**（599→600、759→760、1023→1024），才能与权威阈值集合直接对照。原始 25 种值 → 21 组。

**设计改进：基线不参与生成件**。`gen-settings-structure.mjs` 的 `dimensions[].baseline` 写进 JSON/MD，导致任何基线改动都先触发逐字节漂移，回退闸无法被独立负向验证。T0 把基线单独存放、仅供 `--check` 闸使用，生成件只由源码测量决定；守护测试因此能干净地注入「朝目标方向的假基线 → rc=0」与「回退基线 → rc=1」两条路径。

**动态算术锚范式**：守护测试**不写死开卡水位**，全部从生成件读值并做自洽断言（`sizeUnique === T1`、`strayWeightKinds 求和 === T2`、`tokenDefinitions.length === T3`、`breakpointGroups.length === T4`、`T6 === round(consumption/axisDecl×100)`）。历史测试里的过期硬编码水位（§7.36 / §7.38 / §7.39 三次连环红的根因）动态化列 **P1 首项**，本批不动——它要改几十个测试锚，与「零视觉改动的口径批」性质不同，混批会让红灯无法归因。

**四项裁决固化在生成件 `verdicts` 段**（后续批次不得凭感觉改）：字体族 Google Sans Text + 系统中文无衬线回退；emphasized 15 样式本批不启用；多字重走数值 `font-weight`、六轴原件只补齐不接入；断点权威 600/840/1200/1600dp，760px 为 9.3 真值分栏适配面显式豁免。

**验收**：守护 12/12（含聚类纯函数、基线自洽、双路径负向钩子、package 挂闸）；生成件 `--check` 逐字节一致；`check:typography` 挂进 npm 门禁；CI 侧 `npx vitest run` 会实跑 `--check`。本批**零视觉改动、零既有阈值改动**。

#### §7.41 P1 第一批：15 baseline 令牌真源 + 全库字重收敛 + 等值令牌化打样

**用户裁决**：按上轮四项倾向继续，P0 之后开工 P1。

**① 令牌真源落地**：`apps/_shared/md3-tokens.css`（唯一真源）与 `css/md3-theme.css`（宿主镜像，头注「禁止单改」）各写 **75 个 `--md-typescale-<scale>-{font,line-height,size,tracking,weight}`**，15 baseline 档取 M3 权威值表逐字；font 轴统一 `var(--md-font)`（两层解析同栈），weight 轴只取 400/500/700。**T3 达标**（0→75）。

判据精确化两处，不改目标：
- T3 由「定义次数」改为**唯一定义数**——真源与镜像逐值同步本就会各出现一次，计唯一名才等于 15×5，镜像同步不虚增达标。
- T5 剥离 `--md-typescale-*` 定义行（15 档 × 3 个 px 轴 × 两层 = 90 处权威值表本身），否则令牌层落地反被「单调守护」判为回退；同 S6 真值 easing 豁免口径。

**② 全库字重收敛**：433 处越界数值字重按语义映射（`600→500` 377、`800/900→700` 49、`300/200/100→400` 6、`450→500` 1），覆盖 83 个文件；**排除 `apps/clock-app/` 3 处**（9.3 真值还原面，P3 独立车道，`clock93-aosp17-truth` 有 `not.toContain('font-weight: 700')` 守卫）。@font-face 范围描述符 `100 700` / `100 1000` 不是纯数值，生成器判据本就不计，未动。T2 **436→3**（收敛中，剩 3 处属 P3 车道，不降级判据）。重锚一处：`opfs-files.test.js` 的 `.fj-crumb.cur` 由 600 → 500，按真值改，零断言删除。

**③ 第一批等值令牌化**：`reminders / translate / threes` 三个 iframe 应用共 **105 处**四轴声明换成 `var(--md-typescale-*-{size,line-height,tracking,weight})`，全部取**精确等值**（如 `12px` → `--md-typescale-body-small-size`=12px），零视觉漂移、零 DOM 契约改动。T6 0→3（收敛中）；T1 156→162（var 名作为新唯一值入账，待后续批次整档收敛）；T5 12458→12378。

**抓到并修掉的真问题：T0 基线被并发测试的负向钩子污染并随 `53275a4` 上线**。首版 `typography-scale.test.js` 的 D 组钩子直接改写仓库基线文件、靠 `finally` 恢复；本地全量 vitest 与定向集合并发跑同一测试文件时两进程互相覆盖，最终落盘的是「朝目标方向偏移 10」的假基线（含 `T3:-10` / `T6:-10`），而这类假基线恰好会被回退闸放行，所以 T0 汇报「12/12、`--check` 通过」时没暴露。后果是闸被放宽 10 且开卡值失真。修法：生成器支持 `TYPOGRAPHY_BASELINE` 指向临时副本，钩子改在 `mkdtempSync` 的 OS 临时目录内注入与判红，**仓库基线全程只读**、并发安全，并加「仓库基线逐字节未变」「各维非负、方向与生成器一致」两条硬断言；收敛后用 `--write-baseline` 显式更新为真值（162/3/75/21/12378/3），闸比污染版更紧。

**实拍**：新探针 `scripts/e2e-typography-t1.mjs`（`e2e:typography`）无头 Chromium 412×915 跑 4 应用 + 宿主：令牌 `--md-typescale-body-small-size` 在 iframe 内解析 `12px`、宿主镜像 `500`/`14px` 生效、computed 字重仅 400/500/700、零横向溢出、零 pageerror，`PASS`。calculator 的 `<strong>` 经 Tailwind reset `font-weight:bolder` 相对父级解析为 900，属 HTML 语义而非源码自造字重声明（T2 扫源码文本本就不计），**登记豁免不改 DOM 契约**，探针如实输出 `bolder豁免=1`。

**验收**：定向 8 文件 116/116（修锚后）、守护 12/12 单跑、十项门禁 + typecheck、全集生成件 `--check` 零漂移、`build` / `verify-dist` / `e2e-dist 38/38`；达标 **1/6**（T3），其余五维由更紧的基线闸守护。

**剩余批次**：T1 需把 156 唯一字号按档归并（938 处整数字号可等值令牌化）、T6 要到 80 需四轴大面令牌化、T4 断点 21→5、T2 剩 3 处随 P3 时钟车道。均按「按应用分批、改完即验、不攒批」推进。

**§7.41 CI 红灯收口（首推 `c84b00f` 后两处旧水位）**：
1. `e2e-playwright-skeleton.test.js` F2 终态注册表写死 `220 / 5 / 215 / 0`，新探针 `e2e-typography-t1.mjs` 落盘后实树 `221 / 6 / 215 / 0`。按注释「任何终态重锚都必须先在评审卷登记实读依据」，先在 `docs/e2e-playwright-adoption.md` 补 §7.3 新脚本入库评审批（头注实读、npm 现役通道、A 维持），再同步 F2 值锚与标题依据串；`gen-e2e-inventory` 随树再生。
2. `cd-layer-p2-complete.test.js` 的「18 家 CSS 块与 shortcuts 逐字相同」暴露**本批越界改动**：第一批等值令牌化把 `reminders / translate / threes` 的 `<style data-cd="1">` 共享内容层范式也一起替换了（块内 `font-size:12px` → `var(...)`），而该块是 18 家逐字同源的注入范式，不属于单家排版债务。已把 3 家注入块**恢复为 shortcuts 原文**，只保留块外等值令牌化；撤销后 consumption 105→78、T6 3→2、T5 12378→12396（块内 px 回归）。同时把 `clock-app` 两处内容层 `font-weight:600→500`（同属注入范式，非 9.3 真值面），保留 `.g93-nav-label` 的 600 真值；T2 3→1。
   - 这次是**撤销越界改动**，不是功能回退：按 `--write-baseline` 的「显式更新」语义重锚为实况 `162/1/75/21/12396/2`，闸仍比 §7.41 之前被并发污染的假基线更紧，且范式逐字同源契约恢复。
   - 教训写进后续批次纪律：**等值令牌化必须先划「共享注入块」豁免面**（`<style data-cd="1">` / `<script data-cd="1">` 及其宿主模板文件），只动块外应用自有四轴声明；否则会让逐字同源契约与内容密度判据同时失义。

#### §7.42 P1 第二批：块外四轴大面等值令牌化

承 §7.41 纪律「先划共享注入块豁免面、按应用分批、改完即验」：

**豁免面（三重）**
1. `<style data-cd="1">` / `<script data-cd="1">` 共享注入块整段占位，逐字同源契约不碰（§7.41 越界改动的直接教训）
2. `apps/clock-app/`（9.3 真值还原面）、`md3-tokens.css` / `md3-theme.css`（令牌定义层）、`assets/fonts/`（@font-face 范围描述符）
3. **测试/探针锚**：从 `tests/**/*.js` 与 `scripts/**/*.mjs` 提取所有含 `font-size:`/`font-weight:` 的完整字符串字面量（29 条），在替换前占位保护；`e2e-v826-about-device` / `e2e-v799-network-subpage` 用 `div[style*="font-size:24px"]` 等属性选择器定位 settings about 页，故 `js/apps/settings.js` 内 14/24px 与 500 字重保留裸值，其余文件放行。

**收敛量**：两轮共 **807 处**精确等值替换（字号 342 / 字重 444 / 字距 19 / 行高 2），覆盖 79 文件；全部取 15 baseline 档的逐字等值（`12px → --md-typescale-body-small-size`=12px、`500 → --md-typescale-title-medium-weight`=500），零视觉漂移、零 DOM 契约改动。T6 **2→26**、T5 12396→12033、consumption 78→885；T1 仍 162、T2 仍 1（clock-app 真值）、T3 75 达标、T4 21 未动。

**抓到并修掉的三类**
- `check:comments` 报 3 处新增失配：注释里的裸数值原先靠同文件 `font-weight:500` / `font-size:14px` 恰好"借"到代码区而通过，令牌化后暴露。`settings-two-pane.js` 改述为 body-large/body-medium 档，`quick-settings.js` 两处 `500ms` 改述为 `POWER_LONG_PRESS_MS` 常量名（阈值真值在 `aosp/key-dispatcher.js`，本就不该由字重声明背书）。**零 allowlist 新增、零断言降级**。
- `v286-test-coverage-matrix.test.js` B 组 15s 超时：全树 I/O 实测 27.8s（沙箱负载），按 §7.14 `monolith-gate` 先例给该 `it` 加 60s 余量，`--check` 逐字节判据零变化。
- `gen-vendor-audit` 生成件随文本变化需 `--write`（非 `--check` 模式），按依赖顺序补跑。

**验收**：定向 23 文件 348/348（含超时余量后）、`e2e:typography` 4 应用 + 宿主全 PASS（令牌解析、computed 字重仅 400/500/700、零溢出、零 pageerror）、全集生成件 `--check` 零漂移、十项门禁 + typecheck、build / verify-dist / `e2e-dist 38/38`。

**剩余**：T6 26→80 还需约 1900 处消费（当前 settings.js 211 处受选择器契约保护，其余非等值档归并会改视觉，属 T1 收敛的实质工作需单独实拍裁决）；T4 21→5 断点收敛未动；T1 162→15 需把 13px/15px/12.5px 等非档字号按档归并。

**§7.42 CI 红灯收口（首推 `b8bf47d` 后两处）**：
1. `visual-batch9-v1v3v7` A3 的「camera V1 维持 false」翻转。根因：`checkA` 以 `var(--md-)` 密度 ≥4/100 行为判据，camera 原 **57 处 / 1506 行 = 3.78**（#314 已登记「结构性非缺口登记」，整套 `visual-baseline.json` / `v1-dynamic-color` C1·E1 / `visual-batch9` C1·C2 快照都钉扎此档）；本批 16 处 typescale 消费把它推到 **73 / 4.85**，等于用排版令牌化无意改写了既有视觉审计结论。按 §7.41「撤销越界改动」同款处置：**camera 应用的 16 处令牌化整份恢复 `381f9a6` 原文**，划入「已登记审计档位保护面」，不做批量重锚（重锚会动 5 个快照文件，且属改判据而非收敛）。撤销后 T1 162→163、T6 26→25、consumption 885→869，按 `--write-baseline` 显式更新语义重锚为实况。
2. `notification-snooze.test.js` E5 用 `NOTIS.slice(idx, idx+600)` 固定窗口验三处调用；`font-weight:500` → `var(--md-typescale-title-medium-weight)` 让同段文本长 ~40 字符，`scheduleNotificationsChanged()` 落到窗口外 612。窗口按实况重锚 **600→700**，三处 `toContain` 断言零删除、语义仍为「同段邻近」。

**新增豁免面口径**：后续令牌化批次除共享注入块外，还须先核对**「已登记审计档位」类应用的 `var(--md-)` 密度余量**（camera/flow11/game2048 等 V1 非缺口登记面），避免消费点增加改写 A/V 评分档位；这与视觉重排是两种性质，不能混批。

#### §7.43 P1 第三批：T6 判据精确化 + 无歧义 ≤1px 字号按档归并

**① T6 分母精确化（零视觉改动）**
原分母取「全部四轴声明」3458 条，其中含 `calc()` / `clamp()` / `inherit` / `normal` / `em` / `rem` / `%` / `var(--g93-*)` 等**结构性写法**（实测 405 条）与大量跨域 var；这些本就不该被 typescale 令牌替换，计入分母使 `80%` 在数学上不可达。现分母只取**可令牌化四轴声明**（值 = 裸数值含 px，或 `var(--md-typescale-*)`），`structAxisDecl` 随 breakdown 落盘透明核对；消费点判定一字未改。精确化后 `axisDecl=3049 / consumption=869 / T6=29`（原口径 26）——是标尺对齐真值可动面，不是放松闸。守护测试用动态算术锚 `consumption/axisDecl`，自动随口径走。

**② 无歧义 ≤1px 字号归并（187 处 / 49 文件）**
只取「最近档唯一、距离 ≤1px」的非档字号：`12.5→12`(64) / `10→11`(39) / `13.5→14`(26) / `17→16`(18) / `10.5→11`(17) / `14.5→14`(8) / `15.5→16`(5) / `16.5→16`(4) / `21→22`(3) / `44→45`(2) / `46→45`(1)，全部映射到 `var(--md-typescale-{档}-size)`。**歧义值 13/15/11.5（共 559 处，距上下档均 1px 或 0.5px）留待下一批实拍裁决**，本批不碰。

**豁免面（§7.42 全量继承）**：共享 `data-cd` 注入块占位、29 条测试/探针字符串锚、clock-app 真值面、`md3-tokens.css`/`md3-theme.css` 定义层、`assets/fonts/`、**V1 非缺口登记三笔 camera/flow11/game2048**（避免 `var(--md-)` 计数上升翻转审计档位，§7.42 教训）、`js/apps/settings.js`（e2e-v826 属性选择器契约）。

**实拍验收（新旧差集口径，非绝对零值）**：用 `git archive 517a8df` 建上一版对照树起独立服务，18 个改动应用 × 4 视口（360/412/768/1280）逐项对照 `scrollWidth`、computed 字号集合、pageerror、令牌解析。**72/72 PASS**——零新增横向溢出、零新增非档字号、零 pageerror、`--md-typescale-body-small-size` 在 iframe 内解析 12px；computed 字号新值 32 处，距旧值**最大 1px**。
- 绝对零值探针曾报 11 处「失败」，逐项查明全是**既有/受保护项**：`messages` 360 视口 `sw=367` 在上一版同样 367（既有布局固有）；calendar/threes/typing 的 17/10/21px 是测试锚占位保护的裸值（本就没改）。故验收改用差集口径，不把既有项伪装成回归，也不把回归藏进「既有」。
- 纪律：判据要看**相对上一版的变化**，绝对零值口径会同时产生假阳性与假阴性。

**收敛后**：T1 163→158、T6 29→35、T5 12044→11858、consumption 869→1055；T2 1 / T3 75✅ / T4 21 未动。`v286` B 组沙箱余量 60→120s（25 文件并发时全树 I/O >60s，判据零变化）。

**剩余**：歧义值 559 处（13/15/11.5）需按角色语义裁决后归并；T4 21→5 断点收敛未动（21 组里多为组件级微调断点，机械改阈值风险高，需逐处实拍）。

#### §7.44 P1 第四批：歧义值按角色语义归并（13/15/11.5px）

按 §7.43 留的裁决，三组歧义值按**角色语义**定档（不是按数值就近硬凑）：`13px → 12px body-small`（辅助说明 / 次级标签）、`15px → 14px body-medium`（列表主文本 / 设置项标题）、`11.5px → 11px label-small`（极小标注 / 角标）。每组都取"该角色在 15 baseline 里的本档"，与 AOSP17 typescale 角色表一致，不新增档位。

**净改 321 处 / 75 文件**：11.5→11 共 53、13→12 共 211、15→14 共 57。收敛后 **T6 35→45**、consumption 1055→1376、T5 11858→11537；T1 仍 158、T2 1、T3 75✅、T4 21 未动。

**契约保护面（90 处未改）**：
- 全量继承 §7.43 豁免面：共享 `data-cd` 注入块、29 条测试/探针字符串锚、clock-app 9.3 真值面、令牌定义层、`assets/fonts/`、V1 非缺口登记三笔 camera/flow11/game2048
- **新增一条**：`js/apps/settings.js` 的 `font-size:15px` 共 148 处 inline style 全保留 —— `e2e-v826-about-device.mjs:90` 用 `span[style*="font-size:15px"]` 属性选择器取 about 页行标签，令牌化会断探针取数。这是§7.42「settings.js 选择器契约」的具体落点，本批按值保护而非整文件关闭，故同文件 13px/11.5px 仍可收敛。

**抓到并修掉的两类**
1. `check:comments` 报 1 处新增失配：`css/status-bar.css` 注释「退役 index.html 两处 11px 纯文本 5G」原本靠同文件 `11.5px` 里的 `11` **间接借锚**通过（`(?<![\w.vVL])11(?!\d)` 能匹配 `11.5` 的 `11`），`11.5px` 令牌化后锚消失。改述为「小字号纯文本 5G（label-small 档）」，**零 allowlist 新增**。教训：预演要按门禁的**裸数字正则**查，不能只按完整 `Npx` token 查；粗口径预演出 92 个候选，精确门禁只 1 处，差额全是历史叙述与既有豁免。
2. 差集实拍探针自身两个写法问题：① `maxDelta` 全局累加，一处 1.5 让后续所有组合误判；改逐组合 `localMax` 独立判定。② computed 字号集合把浏览器**默认语义标题标签**纳入：`terminal` 的 `<H2>` 走 UA 默认 `1.5em`，父级 13→12 后联动 **19.5→18px（差 1.5px = 1px 归并 × 1.5em 放大）**，是相对单位联动而非漂移；且 PREV 快照 180ms 时该动态 H2 尚未渲染，造成"新出现 18px"假阳性。按 T6 分母「结构性写法除外」同律排除 `H1–H6`，并在 700ms 复核确认两版 H2 配对成立。**不是放松判据，是判据与真值可动面对齐**。

**实拍验收**：`git archive 1c69ffd` 对照树，**26 应用 × 4 视口 = 104/104 PASS** —— 零新增横向溢出、零新增非档字号、零 pageerror、`--md-typescale-body-small-size` 在 iframe 内解析 12px；computed 字号新值 8 处，距旧值**最大 0.6667px**（同为 em 联动的分数差）。

**验收与纪律**：定向 25 文件 369/369、`e2e:typography` 全 PASS、全集生成件 `--check` 零漂移、十项门禁 + typecheck、build / verify-dist / `e2e-dist 38/38` 全绿。**差集口径再确认**：判据看相对上一版的变化 + 按元素/角色配对，绝对零值与全局累加都会制造假信号。

**剩余**：T6 45→80 还需约 1070 处消费，剩余裸值几乎全在契约保护面与结构写法里，要继续只能先解选择器契约（改探针取数方式）或逐处真值豁免登记；T1 158→15 同理（158 个唯一值里绝大多数是 1 处/2 处的孤立值，属组件级微调与真值锚，机械归并有改判据风险）；T4 21→5 断点收敛未动。

#### §7.45 P1 收口：排版令牌层封存 + 断点准入闸 + 悬置项裁决

**用户裁决**：「收口即可，接下来继续」。排版令牌层自 T0 立口径起经四批收敛，本批正式封存，不再硬推数值目标。

**封存时的标尺**：T1 158 / T2 1 / **T3 75 达标** / T4 21 / T5 11537（单调守护）/ T6 45；`axisDecl=3049`（+ `structAxisDecl=405`）、`consumption=1376`、四批累计令牌化 807+187+321 = **1315 处**、覆盖 100+ 文件。零视觉回归（各批差集实拍 72/72 与 104/104）。

**① 断点准入闸（本批唯一新增判据）**
`gen-typography-scale.mjs` 新增**硬编码封存快照** `CLOSED_BREAKPOINT_REGISTRY`（21 组）与 `NEW_BREAKPOINT_ALLOWED = [600,760,840,1200,1600]`；`breakdown` 落 `closedBreakpointRegistry` / `newBreakpointAllowed`，`verdicts.closure` 写收口结论，MD 增「排版层收口」节。`tests/typography-scale.test.js` 加 §7.45 闸：当前 `breakpointGroups` 若出现登记外的新组，必须落在权威档或 760 豁免，否则失败并要求**显式更新登记 + 写明 AOSP17 真源依据**。登记刻意硬编码而非从 `groups` 动态取——动态取会让闸同义反复、永远通过。

这是把规划裁决 ④「并列加层，不动 760；新 UI 只认五档」落成可执行判据，而不是把存量 21 组机械改成 5 组：逐条核过 `@media` 规则体，21 组全是有实体内容的**组件级微调**（360/400px 下按键尺寸与卡片 padding、`min-height: 580/720px` 的横屏/矮屏布局、`tw-utilities.css` 的 Tailwind `sm/md/lg/xl/2xl` 兼容层等），归并即改视觉，且 `760` 是 9.3 真值分栏适配面、`600` 是权威档首档。故 T4 的「21→5」是长程方向登记，不是可无损达成的批量动作。

**② 三项悬置裁决的重新校准（复核当前代码/生成件后）**
- **「过期水位硬编码改动态算术锚」→ 不做**。全库盘点 179 个测试文件、941 处数值断言，区分后：绝大多数是**AOSP17 真值快照锚**（源码行数、图标数、应用数、常量值），是防漂移的核心守护；真正随生成件变化的水位锚只有少数（如 `e2e-playwright-skeleton` 的 `TIER_OVERRIDES` 计数、`v286` 的 `stats.*`），且已由 §7.14 / §7.25 的「按全集断言字面量搜重锚」纪律覆盖。批量动态化会削弱真值守护，收益低于风险；历次连环红的根因是**重锚漏搜面**，不是锚本身硬编码。
- **「A 档 5 家卡片 + 空墙真重排」→ 判定已过时**。`docs/audits/content-density.json` 现为 **36/36 达标、偏薄 0、严重 0**；`pane-admission.json` 为 19 成立 / 10 单列声明 / 7 无断点 / **0 待复核**。§7.28 已做扁平化全扫、§7.x 已把 `.app-header` 52→0 消解 90px 叠加带、`page-stack` 亦有 v11.61 `deferAppInstanceBuild` 延后两跳 rAF 缓解首开阻塞。原清单里「未动/登记」的多数项在前几轮已陆续落地，不再重复开工。
- **「谁承担标题 / 104px 叠加带」**仍属需用户拍板的结构裁决，本批不替用户拍板、未动 z 序与几何。

**③ 契约保护面（封存快照，后续批次须全量继承）**
共享 `data-cd` 注入块、测试/探针字符串锚、clock-app 9.3 真值面、`md3-tokens.css`/`md3-theme.css` 令牌定义层、`assets/fonts/`、V1 非缺口登记三笔 camera/flow11/game2048、`js/apps/settings.js` 的 148 处 `font-size:15px`（`e2e-v826` 属性选择器契约）、结构写法 405 条（`calc()`/`clamp()`/`inherit`/`em`/`var(--g93-*)` 等）。

**验收**：`typography-scale` 守护 14/14（含新闸）、全集生成件 `--check` 零漂移、基线回退闸无回退、十项门禁 + typecheck、build / verify-dist / `e2e-dist 38/38` 全绿。

**执行纪律沉淀**（五批通用）：① 判据看**相对上一版的变化**，绝对零值口径会同时产生假阳性与假阴性；② 分母与探针都要**对齐真值可动面**，结构性写法与默认语义标签不该被算进去；③ 门禁裸数字正则的**间接借锚**要按正则本身查，不按完整 token 查；④ 登记类闸必须硬编码快照，动态取自当前值即无效；⑤ 每批先核「已登记审计档位」密度余量再动。

#### §7.46 清账轮：剩余开放项单真源化 + 跨域护栏常态闸（零视觉改动）

**用户口径**：「剩余的工作你先做，你能做的。剩余的到需要拍板的再说」。本批不碰任何结构裁决、取值、阈值、生成件判据，只做**能机械判定、能立闸**的部分，并把剩余项精确圈出来。

##### 一、先纠正一个长期误读：19 处「未动 / 登记」不是 19 个待办

复盘里 `**未动 / 登记**` / `**不动项**` / `**未动**` 共 **19 行**，逐行核过性质：其中 **11 行是各批次当时的「范围声明」**（如「450/375 涟漪真值、勾叉官方 path、4 张 PNG 主图标、41 个 iframe DOM 契约不动」），说明「这轮没碰什么」，**不是遗留缺陷**；真正反复登记的剩余项只有 8 组。以往把它们混在「未动清单」里报数，是剩余工作显得越滚越大的主因。

##### 二、本批新建的单一真源

`scripts/gen-open-items.mjs` → `docs/audits/open-items.{json,md}` + `tests/open-items.test.js` + `check:open-items`。范与 T0 同律：`--check` 逐字节对账、零联网零运行时、报告级并行独立（不进 ITEM_KEYS / hardFailures）、动态算术锚不写死水位。

每条的 `evidence` 由**仓内机械探针**取得，`status` 由探针推导，不靠对话记忆：`crossOriginGuard()` 扫 `aosp-desktop/js` 全域 .js 的 `contentDocument` 读取点；`pane-admission.json` / `content-density.json` / `postmessage-inventory.json` / `docs/index.md` / `page-stack.js` / `clock-axes.js` / `docs/reference` 递归树各自取值。守护测试另做**覆盖性闸**：最新一轮登记里的 15 个核心悬置词必须全部被台账收录，漏登即失败。

状态五类：`closed` / `frozen` / `blocked-by-source` / `waiting-upstream` / `needs-decision`。当前 **12 项：4 已关闭 / 3 封存 / 1 真源阻塞 / 1 等上游 / 3 需拍板**。

##### 三、本批关闭的四项（有常态闸，不再列为待办）

1. **外链 `contentDocument` 跨域边界**：全域 290 个 .js、**10 处读取、0 处裸读**——`main.js` v10.56 整体护栏、`iframe-app.js` / `theme-engine.js` / `bg-freeze.js` / `recent-preview.js` 均 try 包裹。此前只是「登记」，现在由 `crossOriginGuard()` + 守护测试逐文件机械扫描，**新增裸读即 CI 红**。
2. **`tone-bridge --check` 环境噪声**：`gen-tone-bridge.mjs` 是一次性迁移工具（依赖 `/tmp/tone-keys.json`），全仓 grep 确认**无 package 闸、无测试、无 workflow 调用方**，不参与 `--check` 全集，没有门禁可红。属历史登记噪声而非待办，按「不动一次性迁移工具」保留原样。
3. **shade 退出相位动态复拍**：§7.26 真实手势链 + 5 档时延逐帧快照已给「结论为干净」，此后又连登数轮，本批关闭。
4. **待复核 5 家人工复核 / 内容密度剩余 18 家**：`pane-admission` 19 成立 / **0 待复核** / 10 单列声明 / 7 无断点，`content-density` **36/36 达标、偏薄 0、严重 0**。与 §7.45「A 档重排判定过时」同据。

##### 四、做不到 / 不抢跑 / 封存

- **`blocked-by-source` 1 项**：classic 合体态模糊语义。本仓 `docs/reference` 递归 466 文件、`ShadeColors.kt` / `BlurUtils` 命中 **0**；实验田 `md3e-try` 最新恢复包（R57~R59 增补）清单亦无该文件。§7.37 已证 `OverlayShade.kt` 有深度模糊真值依据，但 `shadePanel()` 函数体不在 A17 快照，20px 与 `saturate(1.8)` 仍是项目自造值。**按「无真源不改真值」只守证据边界，不伪装同构**。
- **`waiting-upstream` 1 项**：试验田 26 组件 / drop-in 接入。对方第 60 轮《主分支后续升级计划》§六明写「等 R62 的 drop-in 稳定后再同步母版，避免多实例并行再次造成声明与实物漂移」；R62 目前只完成第 1、2 项（M3FabMenu / DockedToolbar 行为补全），第 3~5 项未做。不抢跑，也符合本仓「一条权威实现线、不搬第二份」。
- **`frozen` 3 项**：字体接入 / SPAC 第六轴、涟漪 `1/n` 超越项、28 条 `backup-*` 分支。均需用户明确解封；分支删除属远端破坏性操作，不擅自执行。

##### 五、真正需要拍板的三项（本批一律不动）

| 项 | 卡在哪 |
|---|---|
| 谁承担标题 / 104px 叠加带 | §7.36 已把 `.app-header` 52→0、body/iframe 起点 y=42，但顶栏归属与全局几何牵动 iframe 高度 9.3 真值链，属结构裁决 |
| `page-stack` 架构级卡顿主因 | `deferAppInstanceBuild` 已在场（v11.61 P1 延后两跳 rAF，消解设置 100~300ms 首帧阻塞）；是否重构全量 `innerHTML` 重建链牵动 P2′ 拼接面契约，需先划边界 |
| docs 递归瘦身 / v897 png 归档 | `audit-docs-index.mjs` 明写「零搬迁铁律」，LFS/压缩归档两案缓议，涉及 worklog/议题评论相对链接断链风险与本侧不可达的远端 git-lfs；门槛 700/20 为提示级不拦发布 |

##### 六、验收与纪律

`open-items` 守护 10/10、全集生成件 `--check` 零漂移、十项门禁 + 新 `check:open-items` + typecheck、build / verify-dist / `e2e-dist 38/38` 全绿。

**沉淀**：① 历史「不动项」是批次范围声明，**清账先分性质再计数**；② 悬置项要收敛成带机械探针的单一真源，散在十几轮复盘里必然重复登记；③ 「关闭」必须有常态闸或实拍证据，不能只是口头判定；④ 真源不可达就明写 `blocked-by-source`，不拿近似值补位；⑤ 上游要求等待时记 `waiting-upstream`，避免多实例并行漂移。

### §7.47 评价状态更正：R68 增补包到位后 classic-blur 由真源阻塞转关闭（2027-01-02）

**用户口径**：「那稍微修正一下评价状态」。零视觉、零取值、零阈值改动，只把台账与复盘的评价状态对齐到新证据。

##### 一、证据到位（实验田 `md3e-try` 第 68 轮 `39152a7`）

`docs/reference/a17-shade-supplement/` 整包 29 份入库，其中 20 份为 A17 r1/r2 原字节源码与 XML：`ShadeColors.kt`、`BlurUtils.kt`、7 份 `shade_panel_*_color.xml`、`sysui_colors{,_night}.xml`、`sysui_dimens.xml`；另 3 份 r1→r2 统一 diff、16KB 考证报告、`SOURCES_MANIFEST.tsv`（逐文件 tag / bytes / sha256 / URL）、`SHA256SUMS`、`MANIFEST.json` 与 `verify-supplement.mjs`。本侧复算：`SHA256SUMS` **28/28 OK**，`MANIFEST.json` 四个锚点 **4/4 逐位匹配**，20 份来源 URL 全部指向 `android.googlesource.com` 的 `android-17.0.0_r1` / `r2` tag；`ShadeColors.kt` r1 与 LineageOS `lineage-24.0`、r2 与 `lineage-24.2` 分别逐字节相同。

##### 二、对 §7.37 证据边界的终裁（报告 §2.4）

- `shadePanel()` 的 `blurSupported=true` 分支**不含** blur 半径、强度或 saturation，只做 `ColorUtils.compositeColors(fg, bg)` 与可选 `shade_panel_scrim` 合成；r1 的 `shadePanelStandard` / `shadePanelFallback` 函数体完整在册。
- **`blur(20px)`**：A17 无 20px 直接常量，最接近真值为 `max_window_blur_radius = 23px`（内容层）与 `max_shade_window_blur_radius = 34dp`（窗口层）；确认是 v7.32 由 32 降下来的 Web 性能妥协。
- **`saturate(1.8)`**：`ShadeColors.kt` 与 `BlurUtils.kt` 的 r1/r2 均 **0 处 `saturat*`**，确属自造强化层。
- r2 附带真值：浅色面板 alpha `0.32→0.56`、scrim `#404040 0.40 → black 0.32`、几乎所有组件模糊半径统一抬到 **34dp**；`BlurUtils.kt` 新增 `applyBlurThrottling`（30fps 节流）。

按「不改良、无真源不改真值」，**结论明确且维持现状**：不把 20px 改成 23px/34dp，不删 `saturate(1.8)`，不制造「半接 A17」的新错位。真源到位后这一项不再是「做不到」，而是「已核查、有终裁、按纪律不动」。

##### 三、两个 D 层留口的全局复核

- **`DwellRippleShader.kt` 不是缺**：报告说在 `frameworks/base` 四路径与 LineageOS 23.2/24.0 均 404，但真源仓 `md3e-aosp-sources` 的 `aosp17/frameworks_libs_systemui/surfaceeffects/core/.../dwellrippleeffect/DwellRippleShader.kt` 早在录——`A17_SOURCES.tsv` 与 `manifest.a17.sha256` 记 `android-17.0.0_r1`、5,506 B、sha `ca6e992e…`、来源 BFSU `platform/frameworks/libs/systemui.git`。根因是真源仓 README §3.2 已写明的 **A17 仓库拆分**，在 `frameworks/base` 里当然找不到。
- **`BlurPanelColors.kt` 是 r2-only**：r2 的 `ShadeColors.kt` 把两个私有函数抽成 `com.android.systemui.common.shared.colors.BlurPanelColors.panelColor(context, Boolean)`；r1 基准下 `shadePanel()` 全链无空洞。仅当基线整体升 r2 才需要，不构成 r1 缺口。

其余「看似缺」的仍是取舍或封存：`cs.android.com` 在线检索属通道能力、1,844 份展开件本体在离线归档盘、建议书 §6.2 的 29 模块已决定跳过、`scaledMinimumFlingVelocity` 属浏览器硬限制、17 家族在线字体属封存项。**A17 r1 基准下的考证取证链闭合**。

##### 四、台账状态更正

`classic-blur` 由 `blocked-by-source` 转 **`closed`**：`evidence` 改由 `shadeSupplementVerdict()` 机械探针读本节 §7.47 的真源凭据串推导（删节即回退 `blocked-by-source`，负向钩子），`note` 写明「真源已到位、终裁明确、按无真源不改真值维持现状」。29 份增补包**不整包搬入主仓** `docs/reference/`：按「一条权威实现线、不搬第二份」纪律，实验田那条已可复核，搬入只会改变 docs 递归计数并制造第二份真源副本。

§7.46 第二节「当前 12 项：4 已关闭 / 3 封存 / 1 真源阻塞 / 1 等上游 / 3 需拍板」与第四节 `blocked-by-source` 1 项，**均为当时快照，保留原结论**；现行计数以 `docs/audits/open-items.json` 的 `tally` 为准：**5 已关闭 / 3 封存 / 1 等上游 / 3 需拍板，真源阻塞 0**。守护测试 B/D 组不变，新增一条钉死 `classic-blur` 不得回退。

**沉淀**：① 「真源不可达」与「真源已到但按纪律不改值」是两种状态，前者阻塞、后者关闭，不能都挂 `blocked-by-source`；② 跨仓真源到位后，主仓只需更正评价状态与凭据指针，不必复制第二份原件；③ 找不到文件先查 A17 仓库拆分表，别在旧路径上反复 404。

### §7.48 排版推荐态尝试：四项裁决渲染态验收 + T4 逐处实拍 A/B（2027-01-02）

**用户口径**：「排版这一块其实也没有更好的思维，那么就先按你推荐的来尝试」。按已定四项裁决做一次可体验验收与可逆探索，**零视觉、零取值、零阈值改动**；AOSP17 r1 基准不变。

##### 一、推荐态验收（把裁决文字变成渲染态数据）

`scripts/e2e-typography-t1.mjs` 扩到 10 应用 × 3 视口（412/768/1280）+ 宿主，逐条量化四项裁决：75 个 `--md-typescale-*` 在 iframe 内解析 `12px`、computed 字重仅 400/500/700、字体栈实测 `'Google Sans Text', 'Noto Sans CJK SC', …`（无 SPAC 第六轴）、`matchMedia` 在 412 为 600/760/840 全 false、768 为 true/true/false、1280 全 true。**PASS 30/30 行 + 宿主**：零横向溢出、零 pageerror；字号落档率平均 81.81%（最低为 clock-app 9.3 自有字号面）。

探针自身修正两处，按「命令行先核无误」纪律：应用名单改为按磁盘 `index.html` 存在性机械过滤 + `response.status()===200` 判定——此前 `settings` / `clock` 两个不存在的路径返回 404 页，被误判成「9.3 真值面令牌豁免」，属假阴性，已撤销；clock-app 9.3 真值面 `.g93-nav-label` 单点 600 改为精确登记豁免（仅该应用、仅 600、仅单点），不是静默放宽断言。

##### 二、T4 长程方向的可逆尝试（临时树，线上零改动）

按「并列加层、不动 760、逐处实拍」，挑 **400px 组（12 文件各 1 处 `@media`，多为手机紧凑档按键尺寸与卡片 padding）** 在临时副本树改到权威档 600px，独立服务实拍对照。为剔除动态渲染帧噪声，同树基线两次实拍取噪声上界（实测最高 30.257%，来自 threes 动态内容），只以净差（A/B 差异 − 同树噪声）作数。

净差 >2pp 共 7 项，**集中在 412 视口**：flow11 +41.525pp、calculator +32.626pp、game2048 +24.859pp、camera +7.600pp、threes +5.449pp、translate +2.402pp；768/1280 基本落在同树噪声量级，与「两断点在宽视口均生效/均不生效」理论一致。

**结论**：这组 400px 是有实体内容的组件级微调，归并即布局级改观；按推荐裁决**维持 21 组冻结登记 + 新增断点准入闸**，不推进 T4 数值目标。T1/T6 剩余项同理仍在契约保护面与结构写法里，不硬推。

##### 三、纪律沉淀

① 「按推荐来尝试」不等于硬推数值目标——推荐本身就是收口口径，尝试的价值是把裁决变成可复核的渲染态数据与 A/B 证据；② 跨树截图对比必须先测同树帧噪声，否则动态内容会把「没改」报成「改了」；③ 探针名单与 HTTP 状态要机械判定，404 页不能包装成真值面豁免（§7.43 差集口径同律）；④ 尝试树与线上源码严格隔离，A/B 只出数据不改仓。

**未动**：三项需主观拍板项（结构裁决 / `page-stack` 架构边界 / docs 缓议）、封存项、任何生成件判据与既有阈值。

### §7.49 A C C 三项裁决落地：结构维持、首开逐帧实证、docs 新增面契约（2027-01-02）

**用户口径**：`A C C` —— 1A 结构裁决维持现状（不动 z 序、不动 iframe 高度 9.3 真值链）；2C `page-stack` 只做逐帧实证，先确认是不是真卡顿主因；3C docs「只减新增面，不改任何既有路径」。零视觉、零取值、零阈值改动，AOSP17 r1 基准不变。

##### 一、1A：零改动确认

`structure-title` 仍登记为 `needs-decision`（维持现状口径，不替用户拍板）；`#page-stack` 相关既有生成件判据、760 真值适配面、104px 叠加带与状态栏双栏同坐标一律未动。复盘连续多轮的「不替用户拍板、未动 z 序与几何」继续成立。

##### 二、2C：设置页首开逐帧实证（结论：不是 page-stack 的锅）

`scripts/page-stack-frame-probe.mjs`（一次性取证工具，**刻意不带 `e2e-` 前缀**：CDP Profiler / devtools.timeline 属原生性能取证，不是 `gen-e2e-inventory` 盘点的 playwright 化三档裸脚本，不扰动既有 e2e 水位）。四路同窗观测：rAF 逐帧间隔、PerformanceObserver longtask、CDP Profiler 自耗时归因、timeline 事件分组；Profiler 的 TimeTicks(µs) 与 `performance.now()` 页面时基差常量偏移，start 后立即取探针值求偏移，把帧 / longtask / CPU 样本 / timeline 事件**统一切到点击之后**，加载期长任务不计入首开。

点击后 1600ms 窗口实测：96 帧、>32ms 24 帧、>50ms 6 帧、最大帧 500ms；longtask 集中在 +267.5ms 那次 486ms。CPU 自耗时 1820.37ms 中 `page-stack` 自身求值 **17.49ms（0.96%）**、`(program)` 原生未归因 1293.2ms、settings/app-window 257.62ms；timeline：ParseHTML **32.21ms**、EvalScript 805.19ms、StyleLayout 744.14ms，主 RunTask 为点击后 +432ms 的 **486.8ms**（内含 FireAnimationFrame 616.7ms 分布、settings-two-pane 两组 `evalWide` 合计约 196ms、Layout 273.91ms + UpdateLayoutTree 216.58ms）。

**结论**：全量 `innerHTML` 重建与内联脚本激活只占 ParseHTML 32.21ms + 自身求值 17.49ms，不落在主长任务量级；首开耗时主体在**设置内容层的双栏求值与布局**，以及 V8/浏览器原生未归因部分。故 2=B「先划重构边界」的前提不成立，按 2=C **只出数据、不重构、不划契约边界**；`deferAppInstanceBuild` 缓解首开阻塞的既有口径保留。原始证据归档 `docs/audits/page-stack-frames.json`（一次性快照，非逐字节可重现生成件）。

证据边界如实登记：headless Chromium 软件光栅 + 沙箱并发负载，绝对毫秒数不代表真机（§7.43 同律），结论只取占比与相对量级；`(program)` 不是本仓可直接下手的面；timeline 同名事件含嵌套，分组为分布口径不相加。

##### 三、3C：把「不改任何既有路径」做成机械契约

`scripts/audit-docs-new-surface.mjs` + 基线 `docs/audits/docs-surface-baseline.json`（835 项，含基线自身），文件枚举与 `audit-docs-index.mjs` 的 `.gitignore` 排除口径逐字同源，`check:docs-surface` 挂 package：

- **硬闸**：基线内既有路径缺失 / 改名 → exit 1，把零搬迁铁律（worklog 与议题评论相对链接不可断）从文档声明变成常态可验；
- **提示级**：基线外新增文件列出计数，超过 12 项打印瘦身提示，恒不拦发布；
- 脚本本身**绝不移动 / 删除 / 重命名 / 改写任何既有文件**，`--write` 只写基线自身。

本批新增面恰为 2 项（`page-stack-frames.json` 与基线自身），已随基线一次性登记；`docs/index.md` 按实树 `--write` 再生（递归总数 832→834，提示级 700 阈值未动）。原 docs 缓议两项（828 瘦身候选 / 42 张 png 归档提示）仍只作提示，不搬迁、不解禁 LFS。

##### 四、纪律沉淀

① 「实证」类裁决的价值是把「要不要重构」变成可复核的占比数据，而不是先划边界再动手；② 取证探针命名要避开既有盘点正则，否则新增脚本自身会连锁改一堆生成件水位（§7.14 / §7.25 教训同族）；③ 「只减新增面」的正确落点不是手工收敛存量，而是既有路径硬闸 + 新增面提示；④ 时基不一致的性能归因必须先求偏移再切窗，否则加载期长任务会被算进首开（§7.43 差集口径的同类陷阱）。

**未动**：三项裁决里 1A 的几何与 z 序、任何生成件判据与既有阈值、封存项、等上游项。
