# AOSP `android-17.0.0_r1` 涟漪官方原文与逐值真值表

> 取证日期 2026-12-06。本目录四份 `.java` 是**官方原文逐字副本**，不是移植件、不是二手转述、不是 Web 版对照。
> 本文件用于把此前「GLM 报告 / asset-drop 包 / drop-in 注释」这类**旁证**升级为可复核的**官方原文锚**。

## 一、取证链（三家镜像实测，SHA 完全一致）

只读 ref 广告 `git ls-remote <mirror>/<project>.git refs/tags/android-17* refs/heads/android17*`，三家均 rc=0：

| 镜像 | `platform/manifest` A17 r1 | `platform/frameworks/base` A17 r1 |
|---|---|---|
| BFSU `mirrors.bfsu.edu.cn/git/AOSP` | `7a9e46ba`（tag）→ `5bc9a7ce`（peeled） | `23149ba1`（tag）→ `94b4c163`（peeled） |
| TUNA `mirrors.tuna.tsinghua.edu.cn/git/AOSP` | 同上 | 同上 |
| USTC `mirrors.ustc.edu.cn/aosp` | 同上 | 同上 |

- `android-17.0.0_r2`：manifest `d40c0472` → `8946a827`；frameworks/base `7ebd30a3` → `008444ab`
- 分支：`android17-qpr2-release` `ca5ae5d0`（manifest）/ `008444ab`（base）、`android17-release` `29ace668` / `94b4c163`、`android17-security-release` `6b08b798` / `e76635fd`
- **三家都同步了 A17**。此前记录里「TUNA / USTC 仅 ls-remote 通、BFSU 是唯一主通道」「manifest commit = 94b4c163」两处是错的：`94b4c163` 是 **frameworks/base** 的 peeled commit，不是 manifest。partial clone 在 pack 阶段的 I/O 失败、TUNA sparse 405 属通道问题，不是源端没同步。
- 真正停更在 A16 的只有 GitHub `aosp-mirror`（2025-11-11/12，无 17 tag）。
- `android.googlesource.com` / `cs.android.com` / `dl.google.com` / `maven.google.com` 本侧 403 `policy_default_denied`；`git://` 9418 假通；不走 Gitiles `?format=TEXT`。

**取原文**：本地 `frameworks/base` partial clone（`--filter=blob:none`，tree 64,869 路径），
`git show 94b4c163b7dfe5ce3607f7bb8456f9573f7de57d:<path>` 逐文件导出，零改写。

| 文件 | 源路径（相对 `frameworks/base`） |
|---|---|
| `RippleShader.java` | `graphics/java/android/graphics/drawable/RippleShader.java` |
| `RippleAnimationSession.java` | `graphics/java/android/graphics/drawable/RippleAnimationSession.java` |
| `RippleForeground.java` | `graphics/java/android/graphics/drawable/RippleForeground.java` |
| `RippleDrawable.java` | `graphics/java/android/graphics/drawable/RippleDrawable.java` |

## 二、官方原文逐值表

### framework 会话 · `RippleAnimationSession.java`

| 常量 | 官方值 | 行 |
|---|---|---|
| `ENTER_ANIM_DURATION` | `450` | L42 |
| `EXIT_ANIM_DURATION` | `375` | L43 |
| `NOISE_ANIMATION_DURATION` | `7000` | L44 |
| `MAX_NOISE_PHASE` | `NOISE_ANIMATION_DURATION / 214`（=32） | L45 |
| enter progress | `RenderNodeAnimator(..., .5f)`，450ms | L178-192 |
| exit progress | `RenderNodeAnimator(..., 1f)`，375ms，LINEAR | L153-171 |
| `computeDelay()` | `max(ENTER_ANIM_DURATION - timePassed, 0)` | L136-138 |
| noise loop | `ValueAnimator.ofFloat(mStartTime, mStartTime + MAX_NOISE_PHASE)`，7000ms 播完即停 | L181-213 |

### framework 着色器 · `RippleShader.java`

| 常量 / 算式 | 官方值 | 行 |
|---|---|---|
| `setRadius` | `in_maxRadius = radius * 2.3f` | L138-140 |
| `setResolution` 密度 | `densityScale = 2.1f` → `in_noiseScale = (2.1/w, 2.1/h)` | L194-197 |
| `setNoisePhase` | `in_noisePhase = phase * 0.001f` | L157-159 |
| turbulence scale | `1.5f`；三圆 0.17 / 0.2 / 0.275 | L165-174 |
| rotation | `PI_ROTATE_RIGHT = π*0.0078125`、`PI_ROTATE_LEFT = -π*0.0078125`；1.7π / 2π / 2.75π | L124-125, L175-182 |
| 淡出 | `fadeIn 0→0.13` / `fadeOutNoise 0.4→0.5` / `fadeOutRipple 0.4→1.0` | L103-106 |
| 波心 | `center = mix(in_touch, in_origin, saturate(in_progress * 2.0))` | L107 |
| 环带 | `softRing` `thickness = 0.05 * radius`，`blur = 1.` | L70-76, L108 |
| 遮罩 | `in_hasMask == 1. ? in_shader.eval(p).a > 0. ? 1. : 0. : 1.` | L120 |

### `RippleDrawable.java` / `RippleForeground.java`

| 常量 | 官方值 | 行 |
|---|---|---|
| `MAX_RIPPLES` | `10` | RippleDrawable L157 |
| **`DEFAULT_EFFECT_COLOR`** | **`0x8dffffff`**（alpha 141/255 ≈ 0.553） | RippleDrawable L159 |
| `RIPPLE_ENTER_DURATION` | `225` | RippleForeground L47 |
| `RIPPLE_ORIGIN_DURATION` | `225` | L49 |
| `OPACITY_ENTER_DURATION` | `75` | L51 |
| `OPACITY_EXIT_DURATION` | `150` | L52 |
| `mStartRadius` | `max(w,h) * 0.3f` | L112 |

### SystemUI · `AuthRippleController.kt`

| 常量 | 官方值 | 行 |
|---|---|---|
| `RIPPLE_ANIMATION_DURATION` | `800` (Long) | L423 |

## 三、三处证伪（本轮用官方原文查掉的「第二份实现」隐患）

1. **`DEFAULT_RIPPLE_EFFECT_DURATION = 3000ms` 查无源码依据。**
   在 `frameworks/base` A17 tree（64,869 路径）中检索该标识符，**零命中**；`RippleAnimationSession` / `RippleForeground` / `RippleShader` / `RippleDrawable` 四份原文内也无 3000。
   旧值 `750ms` 同样无依据。试验田 `drop-in/aosp/RippleEngine.ts` 第 41 轮已按真源更正为
   `RippleView` 默认 `1750` / `MediaControlViewBinder.kt` `1500` / `AuthRippleController.kt` `800`。
   > 口径诚实说明：1750 / 1500 的源文件位于 `packages/SystemUI/animation/`（`surfaceeffects`），**不在本轮 `frameworks/base` clone 的 tree 内**，故这两值按 drop-in 第 41 轮取证结论收录、标为 **B 层旁证**；`800` 已在 `frameworks/base` 的 `AuthRippleController.kt` L423 核实为 **A 层官方原文**。不把旁证冒充原文。

2. **AOSP 不存在「多会话 sparkle alpha × 1/n 叠加衰减」。**
   四份官方原文逐行检索 `1/n` / `sessionCount` / `activeSessions` / 按活跃会话数缩放 alpha，**全部零命中**。
   AOSP 每个 ripple 是独立 `RippleForeground` / `RenderNode`，不会把多个会话画进同一个全屏 canvas。
   md3 `ripple-fx.js` 的 `rippleSparkleAlphaScale(n)` 是**全屏单 canvas 叠绘的 Web 平台适配（超越项）**，不是移植值 —— 保留实现但必须标注，不得再以「按源码规则叠加」表述。

3. **sparkle 默认色不是 `0xE6FFFFFF`(0.9)。**
   官方 `DEFAULT_EFFECT_COLOR = 0x8dffffff`(≈0.553)。md3 开关状态层（`m3-controls.js` / `v1153-switch-ripple-port.test.js`）已用 `a: 0.553`（官方值），
   而宿主设置行（`.tp-row`，走 `ripple-fx.js`）用的是 `0xE6FFFFFF`(0.9) 再叠 1/n —— **同一设置页两套 sparkle 亮度，是「点击视觉别扭」的直接根因**。

## 四、与本仓既有实现的关系（分段①裁决）

| 面 | 现状 | 本段动作 |
|---|---|---|
| `aosp/ripple-engine.js` | 第 24 轮版，`AOSP_SYSTEMUI_DURATION = 3000` 自创值 | 退役 3000，按 drop-in 真值表改 1750/1500/800；补 `AOSP_SPARKLE_COLOR`。（本仓引擎无 dwell 模式，故 `dispose()` 不补 `dwellProgram`，与 drop-in 的该处差异如实记录，不造假改动） |
| `js/ripple-fx.js` | sparkle `0xE6FFFFFF`、1/n 自创治理、头注写「Android 16 / API 36」 | sparkle 改官方 `0x8dffffff`；1/n 标注为超越项；版本改 AOSP17 |
| `aosp/expressive-ripple.js` | framework 单模式旧移植，QS 磁贴消费中 | **本段保留**（消费面收敛属分段②，避免一次动全站） |
| `apps/_shared/m3e-ripple.js` | iframe 子应用 Canvas2D 近似 | **本段保留**，分段②统一 |
| `js/charging-ripple.js` | SystemUI 充电涟漪独立实现（`1750` 已与真值表一致） | 不动 |

## 五、纪律

- 一切取值以本目录四份官方原文为 A 层；`drop-in` 结论为 B 层实现线（提效来源，不冒充原文）；`@material/web` / m3.material.io 为 C 层，**不得当真值**。
- 自创值必须标注「超越项 + 为什么必须超越 + 放弃了哪个权威行为」（ROADMAP §移植纪律总纲 §3）。
- 生成件禁手改，随树 `--write` 再生。
