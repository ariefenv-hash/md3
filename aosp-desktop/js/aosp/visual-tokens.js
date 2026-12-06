// ============================================================================
// aosp/visual-tokens.js — md3 **视觉样式唯一真源出口**
// ----------------------------------------------------------------------------
// 用户 2026-12-06 指令：「仅接入关键文件，字体后续再说，先统一所有视觉样式的
// 来源」。本文件是这条指令的落点：**所有视觉样式取值的唯一入口**。
//
// 契约（全局强制，与 docs/aosp-porting-discipline.md 同级）：
//   1. 消费面一律 `import { ... } from './aosp/visual-tokens.js'`，
//      禁止在组件 / CSS / 应用内另写一份色板、形状、圆角、动效、弹簧、涟漪常量；
//   2. CSS 令牌的唯一真源 = `apps/_shared/md3-tokens.css`（41 个 iframe 子应用
//      挂载，宿主 css/md3-theme.css :root 与 theme-engine.js 注入、theme-mode.css
//      浅色覆盖必须与之逐字同值；本轮已对齐 27 个漂移角色）；
//   3. 基准 = AOSP `android-17.0.0_r1`（tag 94b4c163 / frameworks-base peeled），
//      官方 Web 版（@material/web / m3.material.io）有取舍，不得当真值；
//   4. 字体不在本轮范围（用户「字体后续再说」）：字体 @import / --md-font /
//      OnlineFontLibrary / VariableFontPlayground 一律未动、未接入。
//
// 本文件**不定义任何新数值**，只把已考证的真值从各自唯一实现线聚合导出；
// 新增视觉样式取值必须先在其实现线登记并附 AOSP17 源锚，再在此处转出。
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
// ThemePicker 风格 spec + 四象限三色拼盘（drop-in 第 41 轮接入件，AOSP17
// ColorProvider.kt L246-311 / ColorOptionIconView.kt 逐值）
export {
  THEME_STYLE_SPECS, THEME_STYLE_LABELS, buildSchemePreviewColors,
  colorToLab, labToArgb, withLStar,
} from './monet-style-spec.js';

// ---- 形状：Material Shapes 35 底板 + Morph（drop-in 第 41 轮接入件） ----
export {
  MATERIAL_SHAPES_35, LOADING_INDICATOR_SHAPES, LOADING_INDICATOR_MORPHS,
  RoundedPolygon, Morph, Cubic, UNROUNDED_CORNER,
  getLoadingIndicatorMorphCubics, cubicsToSvgPath,
} from './material-shapes.js';

// ---- 动效：AOSP PathInterpolator / cubic-bezier（md3 既有唯一实现线） ----
export {
  cubicBezier, pathInterpolator, EMPHASIZED_PATH, EMPHASIZED,
  APP_OPEN_X_PATH, APP_OPEN_X, STANDARD, STANDARD_DECELERATE,
  EMPHASIZED_DECELERATE, EMPHASIZED_ACCELERATE, FAST_OUT_SLOW_IN,
  NAV_FADE_IN, NAV_FADE_OUT, decelerate, DECELERATE_1_5,
  BACK_PROGRESS_INTERPOLATOR, EMPHASIZED_INTERPOLATOR,
} from './interpolators.js';

// ---- 弹簧：androidx 档位表 + M3 expressive 档（drop-in 第 41 轮接入件） ----
export {
  ANDROIDX_SPRING, STIFFNESS_PRESETS, DAMPING_PRESETS,
} from './spring-presets.js';
export {
  M3_SPRING_EXPRESSIVE_FAST, M3_SPRING_STANDARD_FAST,
  BACK_ANIMATION_SPRING, stepSpring,
} from './m3-spring-spec.js';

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
