// ============================================================================
// spring-presets.js — md3 视觉样式唯一真源 · 接入件
// ----------------------------------------------------------------------------
// 来源：`ariefenv-hash/md3e-try` → `drop-in/aosp/springPresets.ts`（第 41 轮，AOSP
//       android-17.0.0_r1 逐值考证；官方 Web 版不作为基准）。
// 接入方式：esbuild 0.28.2 `--bundle --format=esm --target=es2020`，**仅擦除
//       TypeScript 类型标注与内联依赖**，所有数值 / 算式 / 字符串逐字未改。
// 纪律：本文件是生成件，禁止手改；升级须从 drop-in 原文件重新转译并全链核查。
//       取值真源见 aosp/visual-tokens.js（单一出口）。
// ============================================================================
// dropin_build/src/springPresets.ts
var ANDROIDX_SPRING = {
  StiffnessHigh: 1e4,
  StiffnessMedium: 1500,
  StiffnessMediumLow: 400,
  StiffnessLow: 200,
  StiffnessVeryLow: 50,
  DampingRatioHighBouncy: 0.2,
  DampingRatioMediumBouncy: 0.5,
  DampingRatioLowBouncy: 0.75,
  DampingRatioNoBouncy: 1,
  DefaultDisplacementThreshold: 0.01
};
var STIFFNESS_PRESETS = [
  { label: "High \xB7 10000", value: ANDROIDX_SPRING.StiffnessHigh, note: "\u6781\u786C\u5F39\u7C27 L838" },
  { label: "Medium \xB7 1500", value: ANDROIDX_SPRING.StiffnessMedium, note: "spring() \u9ED8\u8BA4 L843" },
  { label: "MediumLow \xB7 400", value: ANDROIDX_SPRING.StiffnessMediumLow, note: "\u8FDB\u573A/\u9000\u573A\u9ED8\u8BA4 L848" },
  { label: "Low \xB7 200", value: ANDROIDX_SPRING.StiffnessLow, note: "\u8F6F\u5F39\u7C27 L852" },
  { label: "VeryLow \xB7 50", value: ANDROIDX_SPRING.StiffnessVeryLow, note: "\u6781\u8F6F\u5F39\u7C27 L856" }
];
var DAMPING_PRESETS = [
  { label: "HighBouncy \xB7 0.2", value: ANDROIDX_SPRING.DampingRatioHighBouncy, note: "\u9AD8\u5F39\u8DF3 L860" },
  { label: "MediumBouncy \xB7 0.5", value: ANDROIDX_SPRING.DampingRatioMediumBouncy, note: "spring() \u9ED8\u8BA4 L868" },
  { label: "LowBouncy \xB7 0.75", value: ANDROIDX_SPRING.DampingRatioLowBouncy, note: "\u4F4E\u5F39\u8DF3 L876" },
  { label: "NoBouncy \xB7 1", value: ANDROIDX_SPRING.DampingRatioNoBouncy, note: "\u4E34\u754C\u963B\u5C3C L884" }
];
export {
  ANDROIDX_SPRING,
  DAMPING_PRESETS,
  STIFFNESS_PRESETS
};
