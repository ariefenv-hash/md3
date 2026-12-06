// ============================================================================
// aosp/visual-tokens.js — md3 **视觉样式唯一真源出口**
// ----------------------------------------------------------------------------
// 基准：AOSP `android-17.0.0_r1`（frameworks/base peeled 94b4c163）。
// 官方 Web 版（@material/web / m3.material.io）有取舍，不得当真值。
//
// 本文件**不定义任何新数值**，只把已考证的真值从各自唯一实现线聚合导出。
// 2026-12-06 二次收紧（用户「只选取必要的，来确保 UI 所有的样式都统一」）：
//   首轮接入的数份 drop-in 文件（形状底板 / ThemePicker 风格 spec / 弹簧档位）
//   经实测 **UI 零消费**，且各自携带第二份 HCT、第二套弹簧档位、md3 不使用
//   的多边形形状 —— 留着恰恰破坏「来源统一」，已全部退役。真值仍留在
//   md3e-try/drop-in 原仓，需要时按 AOSP17 逐值重接，不预留死代码。
//
// ── UI 样式来源地图（全部样式类别，唯一来源逐类登记） ──────────────────────
//   色板 / 表面 / outline / on-* …………… apps/_shared/md3-tokens.css :root
//        （宿主 css/md3-theme.css、theme-engine.js 注入、theme-mode.css 浅色
//         覆盖与之逐字同值；漂移角色已全部对齐，md3-tokens.test.js 钉死）
//   色彩算法 HCT / CAM16 / TonalPalette …… js/aosp/monet.js（唯一实现线）
//   Monet 风格 / 社区主题 codec ………………… js/aosp/theme-color.js
//   形状 / 圆角 / 时长 / 曲线 / 状态层 / 阴影 … apps/_shared/md3-tokens.css
//        （--md-r-* / --md-duration-* / --md-easing-* / --md-state-* / --md-shadow-*）
//   JS 动效曲线 …………………………………………… js/aosp/interpolators.js（唯一实现线）
//   弹簧物理 ………………………………………………… js/spring.js（makeSpringParams / Spring / Spring2D）
//   涟漪（含 sparkle 官方默认色）……………… js/aosp/ripple-engine.js（唯一实现线）
//   字体不在本轮范围（用户「字体后续再说」），@import / --md-font 一律未动
//
//   ⚠ 组件级场景值（显式豁免，非全局样式源、非第二份实现）：
//     宿主 css/*.css 内若干种自创 cubic-bezier（组件专属进出场动效）与
//     无对应令牌的组件几何圆角由各自组件持有并被精确测试锚定；它们不参与
//     全局样式派生，改动须走组件车道，不得反向污染令牌层。本出口不收编、
//     不改写、不假装它们不存在。
//
// 契约：新增视觉样式取值必须先在其唯一实现线登记并附 AOSP17 源锚，再在此转出；
//       组件 / CSS / 应用内禁止另写第二份色板、形状、动效、弹簧、涟漪常量。
// ============================================================================

/** CSS 令牌单一真源（相对仓库根）；任何 --md-* 基线改动必须落在这里并同步四处 */
export const CSS_TOKEN_SOURCE = 'apps/_shared/md3-tokens.css';
/** AOSP 基准 tag（frameworks/base peeled commit） */
export const AOSP17_BASELINE = 'android-17.0.0_r1@94b4c163';
/** 默认种子色相（与 CSS_TOKEN_SOURCE :root --md-h 同值，非新定义） */
export const DEFAULT_SEED_HUE = 215;

// ---- 色彩：AOSP17 SystemUI monet HCT 色板（md3 既有唯一实现线） ----
export {
  createColorScheme, schemeToCssVars, argbToHex, hctFromArgb, hctToInt,
  TonalPalette, quantizeColors, seedFromQuantized, monetFromRgbaData,
} from './monet.js';
export {
  MONET_STYLES, resolveStyle, buildCustomScheme, parseCommunityTheme,
  blendSeeds, PRESET_COLORS,
} from './theme-color.js';

// ---- 动效：AOSP PathInterpolator / cubic-bezier（md3 既有唯一实现线） ----
export {
  cubicBezier, pathInterpolator, EMPHASIZED_PATH, EMPHASIZED,
  APP_OPEN_X_PATH, APP_OPEN_X, STANDARD, STANDARD_DECELERATE,
  EMPHASIZED_DECELERATE, EMPHASIZED_ACCELERATE, FAST_OUT_SLOW_IN,
  NAV_FADE_IN, NAV_FADE_OUT, decelerate, DECELERATE_1_5,
} from './interpolators.js';

// ---- 弹簧：md3 UI 唯一物理实现线（本轮补齐，首版出口漏登记） ----
export {
  makeSpringParams, OPEN_PARAMS, CLOSE_PARAMS, Spring, Spring2D,
} from '../spring.js';

// ---- 涟漪：AOSP17 framework RippleShader.java 逐值（md3 既有唯一实现线） ----
// 含官方 DEFAULT_EFFECT_COLOR 0x8dffffff（RippleDrawable.java L159）——
// 全站 sparkle 一律取 AOSP_SPARKLE_COLOR，不得再写 0xE6FFFFFF。
export {
  AOSP_ENTER_ANIM_DURATION, AOSP_EXIT_ANIM_DURATION,
  AOSP_NOISE_ANIMATION_DURATION, AOSP_MAX_NOISE_PHASE, AOSP_MAX_RIPPLES,
  AOSP_RADIUS_MULTIPLIER, AOSP_DENSITY_SCALE, AOSP_SPARKLE_COLOR,
  AOSP_RIPPLE_VIEW_DURATION, AOSP_MEDIA_TOUCH_RIPPLE_DURATION,
  AOSP_AUTH_RIPPLE_DURATION, RippleSession, WebGL2RippleRenderer,
  getSharedRippleRenderer, cssColorToRipple,
} from './ripple-engine.js';
