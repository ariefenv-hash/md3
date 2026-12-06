// ============================================================================
// m3-spring-spec.js — md3 视觉样式唯一真源 · 接入件
// ----------------------------------------------------------------------------
// 来源：`ariefenv-hash/md3e-try` → `drop-in/aosp/spring.ts + romSystemModules.ts`（第 41 轮，AOSP
//       android-17.0.0_r1 逐值考证；官方 Web 版不作为基准）。
// 接入方式：esbuild 0.28.2 `--bundle --format=esm --target=es2020`，**仅擦除
//       TypeScript 类型标注与内联依赖**，所有数值 / 算式 / 字符串逐字未改。
// 纪律：本文件是生成件，禁止手改；升级须从 drop-in 原文件重新转译并全链核查。
//       取值真源见 aosp/visual-tokens.js（单一出口）。
// ============================================================================
// dropin_build/src/romSystemModules.ts
import { BACK_PROGRESS_INTERPOLATOR, EMPHASIZED_INTERPOLATOR } from "./interpolators.js";
var PREDICTIVE_BACK_AOSP17 = {
  MAX_SCALE: 0.85,
  INITIAL_ENTERING_SCALE: 0.95,
  MAX_SCRIM_ALPHA_DARK: 0.8,
  MAX_SCRIM_ALPHA_LIGHT: 0.2,
  SPRING_SCALE_FACTOR: 100,
  BACK_ANIM_STIFFNESS: 1500,
  // SpringForce.STIFFNESS_MEDIUM
  BACK_ANIM_DAMPING: 1,
  // SpringForce.DAMPING_RATIO_NO_BOUNCY
  POST_COMMIT_DURATION_MS: 450,
  // DefaultCrossActivityBackAnimation.kt POST_COMMIT_DURATION
  POST_COMMIT_FLING_STIFFNESS: 200,
  // SpringForce.STIFFNESS_LOW
  POST_COMMIT_FLING_DAMPING: 0.75,
  // SpringForce.DAMPING_RATIO_LOW_BOUNCY
  DISPLAY_BOUNDS_MARGIN_DP: 8,
  WINDOW_CORNER_RADIUS_DP: 28,
  ENTERING_START_OFFSET_DP: 96
};
var LINEAGE_CAFFEINE_DURATIONS_SEC = [5 * 60, 10 * 60, 30 * 60, -1];

// dropin_build/src/spring.ts
var M3_SPRING_EXPRESSIVE_FAST = {
  stiffness: 800,
  dampingRatio: 0.6
};
var M3_SPRING_STANDARD_FAST = {
  stiffness: 1400,
  dampingRatio: 0.9
};
function stepSpring(state, dtSeconds, config, threshold = 0.02) {
  const dt = Math.min(dtSeconds, 0.032);
  const subSteps = 2;
  const h = dt / subSteps;
  const k = config.stiffness;
  const c = 2 * config.dampingRatio * Math.sqrt(k);
  for (let i = 0; i < subSteps; i++) {
    const displacement = state.value - state.target;
    const accel = -k * displacement - c * state.velocity;
    state.velocity += accel * h;
    state.value += state.velocity * h;
  }
  const settled = Math.abs(state.value - state.target) < threshold && Math.abs(state.velocity) < threshold * 5;
  if (settled) {
    state.value = state.target;
    state.velocity = 0;
  }
  return !settled;
}
var BACK_ANIMATION_SPRING = {
  stiffness: PREDICTIVE_BACK_AOSP17.BACK_ANIM_STIFFNESS,
  dampingRatio: PREDICTIVE_BACK_AOSP17.BACK_ANIM_DAMPING
};
export {
  BACK_ANIMATION_SPRING,
  M3_SPRING_EXPRESSIVE_FAST,
  M3_SPRING_STANDARD_FAST,
  stepSpring
};
