/**
 * back-pill.js — §7.39 · #42 预测性返回 A17 pill【全量真源同步移植】
 *
 * 权威源（aosp17_truth_snapshot.zip 实拉全文；逐分支对账见 侧边返回小球_A17真源复核.md）：
 * - gestural/EdgePanelParams.kt（389 行）：七套 BackIndicatorDimens（entry / active /
 *   preThreshold / fullyStretched / committed / flung / cancelled）、9 组 PathInterpolator、
 *   createSpring(stiffness,dampingRatio) 全量弹簧池、Step 门控阈值 .165/factor 1.05。
 * - gestural/BackPanel.kt（19,349B）：AnimatedFloat 十二维（horizontalTranslation /
 *   verticalTranslation / scale / scalePivotX / arrowLength / arrowHeight / arrowAlpha /
 *   backgroundAlpha / backgroundWidth / backgroundHeight / backgroundEdgeCornerRadius /
 *   backgroundFarCornerRadius）；stretchTo / stretchBy / snapTo / updateRestingPosition /
 *   setSpring 11 维 `?.let` 沿用语义 / setStretch 9 维 / popOffEdge / popScale /
 *   popArrowAlpha / resetStretch / onDraw（canvas.scale 镜像 + scalePivotX + min(α)）。
 * - gestural/BackPanelController.kt（48,701B）：七态态机 GONE/ENTRY/ACTIVE/INACTIVE/
 *   FLUNG/COMMITTED/CANCELLED；updateArrowState 全分支（backCallback 三语义 +
 *   popVelocity + MIN_DURATION_* 门控 + playWithBackgroundWidthAnimation）；
 *   updateArrowStateOnMove（32dp 重激活/去激活 + 300ms 停留 + y 主导判定）；
 *   handleMoveEvent（xDelta/totalTouchDeltaActive/totalTouchDeltaInactive 累加 +
 *   进度分派）；fullScreenProgress = (x − previousXTranslationOnActiveOffset) /
 *   min(displaySize.x, 412dp)（分母不减 16）；staticThresholdProgress = x/16dp；
 *   setArrowStrokeAlpha（Step<SpringForce> → popArrowAlpha）；setVerticalTranslation
 *   （110 × 15 饱和 + vertical 插值器）；Step<T> 类（阈值回移防闪烁）。
 * - shade/dimens.xml：navigation_edge_* 全量实值。
 *
 * §7.39 相对 §7.24 的六项同步修正（复核报告 R1–R5 一次落地）：
 *   ① 补 INACTIVE / FLUNG 两态 + updateArrowStateOnMove 门控（五态 → 七态）
 *   ② setSpring 11 维按态分派（旧版仅 applyCornerSpring 切 ec/fc 两维）
 *   ③ fullScreenProgress 分母改 min(vw,412) 且记录 activeOffset（旧版锚错 −16）
 *   ④ committed.scale 跟 Kotlin 态机层 0.86f（EdgePanelParams.kt committedIndicator
 *      显式值；dimens.xml:103 的 0.85 为资源层保留值、全快照无 Kotlin 消费点）
 *   ⑤ Step 门控 + popArrowAlpha + 绘制端 min(arrowAlpha, backgroundAlpha)
 *   ⑥ popping 速度常量 / MIN_DURATION_* 门控 / RTL arrowsPointLeft / scalePivotX 原点
 *
 * Web 映射纪律（合规偏离，逐条在录，不伪装源码规则）：
 *   - SpringAnimation/Choreographer → 自持 rAF 循环 + 解析弹簧积分（k(t−x)−c·2√k·v），
 *     按 ≤1/240s 子步稳定化（高 k 至 30000 的显式欧拉稳定域要求）；
 *   - ViewConfiguration 速度/触摆 → 既有 EDGE_CONFIRM_SLOP / ProgressVelocityTracker；
 *   - canvas.scale 镜像 → CSS scaleX + transform-origin；min(α) 父子合成 → 除法归一；
 *   - mainHandler.postDelayed / interactionJankMonitor / 触觉反馈 → setTimeout / 无对应物（硬件层）；
 *   - backCallback.triggerBack/cancelBack 真关窗仍由 gestures.js 承担（pill 只驱动视觉态）。
 */

// 六态 dimens（权威 res/values/dimens.xml；committed s 按 EdgePanelParams.kt 态机层 0.86f）
const DIMS = {
  entry: { w: 0, h: 48, ec: 6, fc: 6, m: 4, s: 0.98, al: 8.6, ah: 5, aa: 0, ba: 1 },
  pre: { w: 51, h: 46, ec: 16, fc: 20, m: 4, s: 0.98, al: 8, ah: 5.6, aa: 1, ba: 1 },
  active: { w: 48, h: 48, ec: 24, fc: 24, m: 14, s: 1, al: 6.4, ah: 7.2, aa: 1, ba: 1 },
  stretch: { w: 60, h: 48, ec: 24, fc: 24, m: 18, s: 1, al: 5.6, ah: 8, aa: 1, ba: 1 },
  // cancelled：宽→0，箭头拉长压扁 12×0，edge 圆角回 6（navigation_edge_cancelled_*）
  cancelled: { w: 0, h: 48, ec: 6, fc: 6, m: 4, s: 0.98, al: 12, ah: 0, aa: 0, ba: 0 },
  // committed：Kotlin 态机层 scale 0.86f（EdgePanelParams.kt committedIndicator 显式 copy 值）
  committed: { w: 48, h: 48, ec: 24, fc: 24, m: 14, s: 0.86, al: 6.4, ah: 7.2, aa: 0, ba: 0 },
};

// PathInterpolator 源码值（EdgePanelParams.kt L157-165）→ 三次贝塞尔控制点
// 权威 8 组独立定义 + 1 组复用（arrowAngle = entryWidth）
const INTERP = {
  entryWidth: [0.19, 1.27, 0.71, 0.86],              // L157
  entryWidthTowardsEdge: [1.0, -3.0, 1.0, 1.2],      // L158
  activeWidth: [0.7, -0.24, 0.48, 1.21],             // L159
  arrowAngle: [0.19, 1.27, 0.71, 0.86],              // L160 = entryWidthInterpolator（复用）
  horizontal: [0.2, 1.0, 1.0, 1.0],                  // L161
  vertical: [0.5, 1.15, 0.41, 0.94],                 // L162
  farCorner: [0.03, 0.19, 0.14, 1.09],               // L163
  edgeCorner: [0.0, 1.11, 0.85, 0.84],               // L164
  height: [1.0, 0.05, 0.9, -0.29],                   // L165
};

// 弹簧常量池（createSpring(stiffness, dampingRatio) 源码值；按态分派见 IND[].springs）
const SPRING = {
  width: [450, 0.65], height: [1500, 0.45], edgeCorner: [150, 0.5], farCorner: [300, 0.5],
  margin: [800, 0.76], scale: [120, 0.8], arrow: [600, 0.4],
  arrowAlphaPost: [180, 0.9], arrowAlphaPre: [2000, 0.6],
  bgAlphaCommit: [1400, 1], bgAlphaCancel: [450, 1],
  vertical: [30000, 1], scaleCommit: [5700, 1],
};

// §7.39 弹簧池补齐（EdgePanelParams.kt 逐态 createSpring 直值）
const S_ACTIVE_ARROW = [1500, 0.29];       // activeCommittedArrowLengthSpring / HeightSpring
const S_FLUNG_COMMITTED = [10000, 1];      // flungCommitted{Width,Height,EdgeCorner,FarCorner}Spring
const S_FLUNG_ARROW = [850, 0.46];         // flungIndicator.arrowDimens length/heightSpring
const S_ACTIVE_WIDTH = [850, 0.75];        // activeIndicator.backgroundDimens.widthSpring
const S_ACTIVE_HEIGHT = [10000, 1];        // activeIndicator.backgroundDimens.heightSpring
const S_ACTIVE_MARGIN = [1000, 0.8];       // activeIndicator.horizontalTranslationSpring
const S_ACTIVE_SCALE = [325, 0.55];        // activeIndicator.scaleSpring
const S_PRE_ARROW = [100, 0.6];            // preThresholdIndicator.arrowDimens length/heightSpring
const S_PRE_WIDTH = [650, 1];              // preThresholdIndicator.backgroundDimens.widthSpring
const S_PRE_HEIGHT = [1500, 0.45];         // preThresholdIndicator.backgroundDimens.heightSpring
const S_PRE_FAR = [300, 1];                // preThresholdIndicator.backgroundDimens.farCornerRadiusSpring
const S_PRE_EDGE = [250, 0.5];             // preThresholdIndicator.backgroundDimens.edgeCornerRadiusSpring
const S_PRE_MARGIN = [6000, 1];            // preThresholdIndicator.horizontalTranslationSpring
const S_PRE_SCALE = [120, 0.8];            // preThresholdIndicator.scaleSpring
const S_CORNER_ACTIVE_EDGE = [2600, 0.855]; // activeIndicator.backgroundDimens.edgeCornerRadiusSpring
const S_CORNER_ACTIVE_FAR = [1200, 0.30];   // activeIndicator.backgroundDimens.farCornerRadiusSpring
const S_COMMITTED_ALPHA = [1400, 1];       // committedIndicator.backgroundDimens.alphaSpring
const S_COMMITTED_SCALE = [5700, 1];       // committedIndicator.scaleSpring
const S_CANCELLED_ALPHA = [450, 1];        // cancelledIndicator.backgroundDimens.alphaSpring

const FINGER_OFFSET = 64;      // navigation_edge_finger_offset 64dp
const MIN_ARROW_Y = 64;        // navigation_edge_arrow_min_y 64dp
const STATIC_THRESHOLD = 16;   // navigation_edge_action_drag_threshold 16dp
const PROGRESS_THRESHOLD = 412;// navigation_edge_action_progress_threshold 412dp
const REACTIVATION_THRESHOLD = 32;  // navigation_edge_action_reactivation_drag_threshold 32dp
const DEACTIVATION_THRESHOLD = -32; // getter = -field（navigation_edge_action_deactivation_drag_threshold）
const RUBBERBAND = 15;         // BackPanelController rubberbandAmount
const EDGE_PANEL_H = 268;      // navigation_edge_panel_height
const EDGE_PANEL_W = 105;      // navigation_edge_panel_width（canvas 镜像基准）
const TOUCH_SLOP = 8;          // ViewConfiguration.scaledTouchSlop ≈ 8dp
const MIN_FLING_DISTANCE = TOUCH_SLOP * 3; // Controller L239 minFlingDistance = scaledTouchSlop*3 = 24dp

// BackPanelController.kt L60-79 时序门控与 popping 速度（全量同步）
const MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION = 300;
const MIN_DURATION_ACTIVE_AFTER_INACTIVE_ANIMATION = 130;
const MIN_DURATION_CANCELLED_ANIMATION = 200;
const MIN_DURATION_COMMITTED_ANIMATION = 80;
const MIN_DURATION_COMMITTED_AFTER_FLING_ANIMATION = 120;
const MIN_DURATION_INACTIVE_BEFORE_FLUNG_ANIMATION = 50;
const MIN_DURATION_INACTIVE_BEFORE_ACTIVE_ANIMATION = 160;
const MIN_DURATION_ENTRY_BEFORE_ACTIVE_ANIMATION = 10;
const MAX_DURATION_ENTRY_BEFORE_ACTIVE_ANIMATION = 100;
const MIN_DURATION_FLING_ANIMATION = 160;
const MIN_DURATION_ENTRY_TO_ACTIVE_CONSIDERED_AS_FLING = 100;
const MIN_DURATION_INACTIVE_TO_ACTIVE_CONSIDERED_AS_FLING = 400;
const FAILSAFE_DELAY_MS = 350;
const POP_ON_FLING_DELAY = 60;
const POP_ON_FLING_VELOCITY = 2;
const POP_ON_COMMITTED_VELOCITY = 3;
const POP_ON_ENTRY_TO_ACTIVE_VELOCITY = 4.5;
const POP_ON_INACTIVE_TO_ACTIVE_VELOCITY = 4.7;
const POP_ON_INACTIVE_VELOCITY = -1.5;
const COMMON_ARROW_ALPHA_THRESHOLD = 0.165;   // commonArrowDimensAlphaThreshold
const COMMON_ARROW_ALPHA_FACTOR = 1.05;       // commonArrowDimensAlphaFactor

/** Step<T>（BackPanelController.kt L1102-1154 逐字；阈值回移防箭头闪烁） */
class Step {
  constructor(threshold, factor, postThreshold, preThreshold) {
    this.threshold = threshold;
    this.factor = factor;
    this.lowerFactor = 2 - factor;
    this.postThreshold = postThreshold;
    this.preThreshold = preThreshold;
    this.reset();
  }
  reset() {
    this.hasCrossedUpperBoundAtLeastOnce = false;
    this.progress = 0;
    this.startValue = { value: this.preThreshold, isNewState: false };
    this.previousValue = this.startValue;
  }
  get(progress) {
    this.progress = progress;
    const hasCrossedUpperBound = progress > this.threshold * this.factor;
    const hasCrossedLowerBound = progress > this.threshold * this.lowerFactor;
    let out;
    if (hasCrossedUpperBound && !this.hasCrossedUpperBoundAtLeastOnce) {
      this.hasCrossedUpperBoundAtLeastOnce = true;
      out = { value: this.postThreshold, isNewState: true };
    } else if (hasCrossedLowerBound) {
      out = { ...this.previousValue, isNewState: false };
    } else if (this.hasCrossedUpperBoundAtLeastOnce) {
      this.hasCrossedUpperBoundAtLeastOnce = false;
      out = { value: this.preThreshold, isNewState: true };
    } else {
      out = this.startValue;
    }
    return (this.previousValue = out);
  }
}

// 两个共享 Step（EdgePanelParams.kt commonArrowDimensAlphaSpring / ...Interpolator）
const commonAlphaSpringStep = new Step(
  COMMON_ARROW_ALPHA_THRESHOLD, COMMON_ARROW_ALPHA_FACTOR,
  SPRING.arrowAlphaPost, SPRING.arrowAlphaPre,
);
const commonAlphaInterpolatorStep = new Step(
  COMMON_ARROW_ALPHA_THRESHOLD, COMMON_ARROW_ALPHA_FACTOR, 1, 0,
);

/**
 * 七套 BackIndicatorDimens（EdgePanelParams.kt update() 逐字）。
 * springs 键 = BackPanel.setSpring 11 维：al/ah/aa/ba/w/h/ec/fc/s/m/y；null = 该态不换（沿用）。
 * l/h/a/w/ht/px 为 null 时按 `updateRestingPosition(pos==null) return` 语义保持上一值。
 */
const IND = {
  entry: {
    ht: DIMS.entry.m, s: DIMS.entry.s, px: DIMS.pre.w,
    springs: { al: SPRING.arrow, ah: SPRING.arrow, s: SPRING.scale, y: SPRING.vertical,
      m: SPRING.margin, ba: null, w: SPRING.width, h: SPRING.height, ec: SPRING.edgeCorner, fc: SPRING.farCorner },
    arrow: { l: DIMS.entry.al, h: DIMS.entry.ah, a: DIMS.entry.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.entry.ba, w: DIMS.entry.w, h: DIMS.entry.h, ec: DIMS.entry.ec, fc: DIMS.entry.fc },
  },
  pre: {
    ht: DIMS.pre.m, s: DIMS.pre.s, px: DIMS.pre.w,
    springs: { al: S_PRE_ARROW, ah: S_PRE_ARROW, s: S_PRE_SCALE, y: null,
      m: S_PRE_MARGIN, ba: null, w: S_PRE_WIDTH, h: S_PRE_HEIGHT, ec: S_PRE_EDGE, fc: S_PRE_FAR },
    arrow: { l: DIMS.pre.al, h: DIMS.pre.ah, a: DIMS.pre.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.pre.ba, w: DIMS.pre.w, h: DIMS.pre.h, ec: DIMS.pre.ec, fc: DIMS.pre.fc },
  },
  active: {
    ht: DIMS.active.m, s: DIMS.active.s, px: DIMS.active.w,
    springs: { al: S_ACTIVE_ARROW, ah: S_ACTIVE_ARROW, s: S_ACTIVE_SCALE, y: null,
      m: S_ACTIVE_MARGIN, ba: null, w: S_ACTIVE_WIDTH, h: S_ACTIVE_HEIGHT,
      ec: S_CORNER_ACTIVE_EDGE, fc: S_CORNER_ACTIVE_FAR },
    arrow: { l: DIMS.active.al, h: DIMS.active.ah, a: DIMS.active.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.active.ba, w: DIMS.active.w, h: DIMS.active.h, ec: DIMS.active.ec, fc: DIMS.active.fc },
  },
  cancelled: {
    // entryIndicator.copy(bg.copy(width=0, alpha=0, alphaSpring=450/1))
    ht: DIMS.entry.m, s: DIMS.entry.s, px: DIMS.pre.w,
    springs: { al: SPRING.arrow, ah: SPRING.arrow, s: SPRING.scale, y: SPRING.vertical,
      m: SPRING.margin, ba: S_CANCELLED_ALPHA, w: SPRING.width, h: SPRING.height,
      ec: SPRING.edgeCorner, fc: SPRING.farCorner },
    arrow: { l: DIMS.cancelled.al, h: DIMS.cancelled.ah, a: DIMS.cancelled.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.cancelled.ba, w: DIMS.cancelled.w, h: DIMS.entry.h,
      ec: DIMS.entry.ec, fc: DIMS.entry.fc },
  },
  committed: {
    // activeIndicator.copy(ht=null, px=null, arrow l/h=null, bg alpha=0 width=null, scale=.86)
    ht: null, s: DIMS.committed.s, px: null,
    springs: { al: S_ACTIVE_ARROW, ah: S_ACTIVE_ARROW, s: S_COMMITTED_SCALE, y: null,
      m: null, ba: S_COMMITTED_ALPHA, w: S_FLUNG_COMMITTED, h: S_FLUNG_COMMITTED,
      ec: S_FLUNG_COMMITTED, fc: S_FLUNG_COMMITTED },
    arrow: { l: null, h: null, a: DIMS.committed.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.committed.ba, w: null, h: DIMS.committed.h,
      ec: DIMS.committed.ec, fc: DIMS.committed.fc },
  },
  flung: {
    // committedIndicator.copy(arrow l/h=active 值 + 850/.46 弹簧)
    ht: DIMS.active.m, s: DIMS.active.s, px: null,
    springs: { al: S_FLUNG_ARROW, ah: S_FLUNG_ARROW, s: S_COMMITTED_SCALE, y: null,
      m: null, ba: S_COMMITTED_ALPHA, w: S_FLUNG_COMMITTED, h: S_FLUNG_COMMITTED,
      ec: S_FLUNG_COMMITTED, fc: S_FLUNG_COMMITTED },
    arrow: { l: DIMS.active.al, h: DIMS.active.ah, a: DIMS.active.aa,
      alphaSpring: commonAlphaSpringStep, alphaStep: commonAlphaInterpolatorStep },
    bg: { a: DIMS.active.ba, w: DIMS.active.w, h: DIMS.active.h,
      ec: DIMS.active.ec, fc: DIMS.active.fc },
  },
  fullyStretched: {
    // 九维 springs 全 null（null = 沿用上一态弹簧），供 setStretch 的 stretchBy 目标
    ht: DIMS.stretch.m, s: DIMS.stretch.s, px: null,
    springs: { al: null, ah: null, aa: null, ba: null, w: null, h: null, ec: null, fc: null, s: null, m: null, y: null },
    arrow: { l: DIMS.stretch.al, h: DIMS.stretch.ah, a: DIMS.stretch.aa, alphaSpring: null, alphaStep: null },
    bg: { a: DIMS.stretch.ba, w: DIMS.stretch.w, h: DIMS.stretch.h, ec: DIMS.stretch.ec, fc: DIMS.stretch.fc },
  },
};

/**
 * v9.22 #191 差异 1：ProgressVelocityTracker（wm.shell/back/ProgressVelocityTracker.kt
 * 50 行全文实拉，快照 docs/reference/frameworks-base/wm-shell/back/）。
 * Web 同构：100ms 滑窗 Δprogress/Δt（VelocityTracker horizon 同量级）。
 */
export class ProgressVelocityTracker {
  constructor(horizonMs = 100) {
    this.horizonMs = horizonMs;
    this.samples = [];
  }
  addPosition(timeMillis, position) {
    this.samples.push({ t: timeMillis, p: position });
    const cutoff = timeMillis - this.horizonMs;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) this.samples.shift();
  }
  calculateVelocity() {
    if (this.samples.length < 2) return 0;
    const first = this.samples[0], last = this.samples[this.samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0) return 0;
    return (last.p - first.p) / dt;
  }
  resetTracking() { this.samples = []; }
}

/** 三次贝塞尔缓动求值（PathInterpolator 同构；支持负控制点过冲） */
function bezier(p1x, p1y, p2x, p2y) {
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sampleX(t) - x) / d;
    }
    return ((ay * t + by) * t + cy) * t;
  };
}
const E = {};
for (const [k, [a, b, c, d]] of Object.entries(INTERP)) E[k] = bezier(a, b, c, d);
const saturate = (v) => Math.max(0, Math.min(1, v));

/**
 * AnimatedFloat（BackPanel.kt L180-275 同构）：restingPosition / pos / v / spring(k,c)。
 * Web 积分沿用 §7.23 子步稳定化（k 至 30000 的显式欧拉稳定域），公式与源码值全不变。
 */
class Spring {
  constructor(k, c) { this.k = k; this.c = c; this.pos = 0; this.v = 0; this.resting = 0; this.target = 0; }
  /** spring setter（animation.cancel() + spring=value）——cancel 丢弃速度 */
  set(k, c) { this.k = k; this.c = c; this.v = 0; }
  snap(p) { this.resting = this.target = p; this.pos = p; this.v = 0; }
  snapToRestingPosition() { this.snap(this.resting); }
  /** stretchTo(stretchAmount, startingVelocity?, springForce?) */
  stretchTo(amount, startingVelocity = null, springForce = null) {
    if (springForce) this.set(...springForce);
    if (startingVelocity !== null) this.v = startingVelocity;
    this.target = this.resting + amount;
  }
  /** stretchBy(finalPosition, amount) = resting + amount×(final−resting) */
  stretchBy(finalPosition, amount) {
    this.target = this.resting + amount * ((finalPosition ?? 0) - this.resting);
  }
  /** updateRestingPosition(pos, animated) —— null 保持上一值 */
  updateRestingPosition(pos, animated = true) {
    if (pos == null) return;
    this.resting = pos;
    if (animated) this.target = this.resting;
    else this.snap(this.resting);
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = this.k * (this.target - this.pos) - this.c * 2 * Math.sqrt(this.k) * this.v;
      this.v += a * h;
      this.pos += this.v * h;
    }
  }
  settled() { return Math.abs(this.target - this.pos) < 0.05 && Math.abs(this.v) < 0.5; }
}

// 十二维 AnimatedFloat（BackPanel.kt allAnimatedFloat）
const S = {
  w: new Spring(...SPRING.width), h: new Spring(...SPRING.height),
  ec: new Spring(...SPRING.edgeCorner), fc: new Spring(...SPRING.farCorner),
  m: new Spring(...SPRING.margin), s: new Spring(...SPRING.scale),
  al: new Spring(...SPRING.arrow), ah: new Spring(...SPRING.arrow),
  aa: new Spring(...SPRING.arrowAlphaPre), ba: new Spring(450, 1),
  y: new Spring(...SPRING.vertical), px: new Spring(...SPRING.width),
};
/** setSpring 11 维 `?.let { spring = it }`（BackPanel.kt L428-447；null 沿用上一态） */
function setSpring(springs) {
  const map = { al: S.al, ah: S.ah, aa: S.aa, ba: S.ba, w: S.w, h: S.h,
    ec: S.ec, fc: S.fc, s: S.s, m: S.m, y: S.y };
  for (const [k, sp] of Object.entries(springs || {})) {
    if (sp && map[k]) map[k].set(...sp);
  }
}

let el = null, arrow = null, side = 'left', isLeftPanel = true, arrowsPointLeft = false;
let state = 'GONE', previousState = 'GONE';
let startY = 0, rafId = 0, lastT = 0;
let entrySeeded = false;
const velocityTracker = new ProgressVelocityTracker();
// BackPanelController 时序与增量状态
let gestureEntryTime = 0, gestureInactiveTime = 0;
let previousXTranslation = 0, previousXTranslationOnActiveOffset = 0;
let totalTouchDeltaActive = 0, totalTouchDeltaInactive = 0, touchDeltaStartX = 0;
let pastThresholdWhileEntryOrInactiveTime = 0, entryToActiveDelay = 0;
let prevPreThresholdInterp = 'entryWidth';
const timers = new Set();
const animEndListeners = [];   // DynamicAnimation.OnAnimationEndListener 同构（tick 落定分派）
let failsafeId = 0, hapticCount = 0;
function later(fn, ms) {
  const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
  timers.add(id);
  return id;
}
/** cancelAllPendingAnimations（Controller L359-365）：清 timers + 落定监听 + failsafe */
function cancelPending() {
  for (const id of timers) clearTimeout(id);
  timers.clear();
  animEndListeners.length = 0;
  failsafeId = 0;
}
/** addAnimationEndListener：弹簧已 settled → false（调用方 scheduleFailsafe），否则登记 */
function addAnimationEndListener(spring, onEnd) {
  if (spring.settled()) return false;
  animEndListeners.push({ spring, onEnd });
  return true;
}
/** onEndSetGoneStateListener.runnable（Controller L218-222） */
function onEndSetGoneStateListener() {
  cancelFailsafe();
  updateArrowState('GONE');
}
/** scheduleFailsafe / cancelFailsafe / onFailsafe（Controller L1008-1023） */
function scheduleFailsafe() {
  cancelFailsafe();
  failsafeId = later(() => updateArrowState('GONE', true), FAILSAFE_DELAY_MS);
}
function cancelFailsafe() {
  if (failsafeId) { clearTimeout(failsafeId); timers.delete(failsafeId); failsafeId = 0; }
}
/**
 * performActivated/DeactivatedHapticFeedback（Controller L968-980）：
 * HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE/_DEACTIVATE 在 Web 无常量对应物，
 * 用 Vibration API 的短促脉冲近似；桌面/无振动硬件时 navigator.vibrate 静默，
 * 不改变态机。Web 平台适配，不伪装源码语义。
 */
function haptic(kind) {
  hapticCount++;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try { navigator.vibrate(kind === 'activate' ? 10 : 5); } catch { /* 无振动硬件/被策略拒绝 */ }
}
const now = () => performance.now();
const elapsedTimeSinceEntry = () => now() - gestureEntryTime;
const elapsedTimeSinceInactive = () => now() - gestureInactiveTime;

/**
 * v7.23 箭头几何（BackPanel.kt drawArrow / Canvas.drawPath 同构）：
 * arrowPath.moveTo(dx, -dy); arrowPath.lineTo(0f, 0f); arrowPath.lineTo(dx, dy)
 * dx = arrowLength.pos，dy = arrowHeight.pos（半高，垂直总张开 2·ah）；
 * arrowOffset = (backgroundWidth − dx)/2 使箭头整体居中于背景。
 */
function arrowPathD(al, ah) {
  const cx = 24, cy = 24;
  const h = Math.max(0, ah); // 权威 arrowHeight = 半高（center → top）
  const l = Math.max(0, al);
  const xa = (cx + l / 2).toFixed(2);
  const xb = (cx - l / 2).toFixed(2);
  const ya = (cy - h).toFixed(2);
  const yb = (cy + h).toFixed(2);
  return `M${xa},${ya} L${xb},${cy} L${xa},${yb}`;
}

function render() {
  if (!el) return;
  const left = isLeftPanel;
  const x = left ? S.m.pos : window.innerWidth - S.m.pos - S.w.pos;
  const cy = S.y.pos;
  const ec = Math.max(0, S.ec.pos), fc = Math.max(0, S.fc.pos);
  el.style.borderRadius = left
    ? `${ec}px ${fc}px ${fc}px ${ec}px`
    : `${fc}px ${ec}px ${ec}px ${fc}px`;
  el.style.width = `${Math.max(0, S.w.pos)}px`;
  el.style.height = `${Math.max(0, S.h.pos)}px`;
  const ba = Math.max(0, Math.min(1, S.ba.pos));
  el.style.opacity = String(ba);
  // canvas.scale(scale, scale, scalePivotX, 0f)：pivot 相对面板左缘、垂直居中
  el.style.transformOrigin = `${S.px.pos}px 50%`;
  el.style.transform =
    `translate3d(${x}px, ${cy - S.h.pos / 2}px, 0) scale(${Math.max(0, S.s.pos)})`;
  arrow.style.width = '48px';
  arrow.style.height = '48px';
  const pathEl = arrow.querySelector && arrow.querySelector('path');
  if (pathEl) pathEl.setAttribute('d', arrowPathD(S.al.pos, S.ah.pos));
  // 真源 arrowPaint.alpha = 255·min(arrowAlpha.pos, backgroundAlpha.pos)；
  // Web 父子 opacity 相乘 → 子层归一除法，合成值 = min(aa, ba)
  const aa = Math.max(0, Math.min(1, S.aa.pos));
  arrow.style.opacity = String(ba > 0.001 ? Math.min(aa, ba) / ba : 0);
  // arrowPointsAwayFromEdge = !(arrowsPointLeft xor isLeftPanel)
  const arrowPointsAwayFromEdge = arrowsPointLeft === left;
  arrow.style.transform = arrowPointsAwayFromEdge ? 'scaleX(-1)' : '';
}

function tick(t) {
  const dt = Math.min((t - lastT) / 1000, 1 / 30) || 1 / 60;
  lastT = t;
  let live = false;
  for (const s of Object.values(S)) { s.step(dt); if (!s.settled()) live = true; }
  render();
  // DynamicAnimation.OnAnimationEndListener 分派：对应弹簧落定即回调（rAF 等价于 Choreographer）
  for (let i = animEndListeners.length - 1; i >= 0; i--) {
    const l = animEndListeners[i];
    if (l.spring.settled()) { animEndListeners.splice(i, 1); l.onEnd(); }
  }
  // Web 兜底：收尾态弹簧全部落定即回 GONE（源码由 end listener / failsafe 驱动，
  // 上方 later() 定时器已按 MIN_DURATION_* 落位，此处仅防 rAF 空转）
  if (!live && (state === 'COMMITTED' || state === 'CANCELLED')) {
    updateArrowState('GONE');
    return;
  }
  rafId = live ? requestAnimationFrame(tick) : 0;
}
function wake() {
  if (!rafId) { lastT = now(); rafId = requestAnimationFrame(tick); }
}

/** setRestingDimens（BackPanel.kt L400-420）：三维度恒 animate，其余按旗标 */
function setRestingDimens(restingParams, animate = true) {
  S.m.updateRestingPosition(restingParams.ht);
  S.s.updateRestingPosition(restingParams.s);
  S.ba.updateRestingPosition(restingParams.bg.a);
  S.aa.updateRestingPosition(restingParams.arrow.a, animate);
  S.al.updateRestingPosition(restingParams.arrow.l, animate);
  S.ah.updateRestingPosition(restingParams.arrow.h, animate);
  S.px.updateRestingPosition(restingParams.px, animate);
  S.w.updateRestingPosition(restingParams.bg.w, animate);
  S.h.updateRestingPosition(restingParams.bg.h, animate);
  S.ec.updateRestingPosition(restingParams.bg.ec, animate);
  S.fc.updateRestingPosition(restingParams.bg.fc, animate);
}

/** setStretch（BackPanel.kt L315-367）：九维 stretchBy(finalPosition, amount) */
function setStretch(amounts, fully) {
  S.m.stretchBy(fully.ht, amounts.horizontalTranslationStretchAmount);
  S.al.stretchBy(fully.arrow.l, amounts.arrowStretchAmount);
  S.ah.stretchBy(fully.arrow.h, amounts.arrowStretchAmount);
  S.aa.stretchBy(fully.arrow.a, amounts.arrowAlphaStretchAmount);
  S.ba.stretchBy(fully.bg.a, amounts.backgroundAlphaStretchAmount);
  S.w.stretchBy(fully.bg.w, amounts.backgroundWidthStretchAmount);
  S.h.stretchBy(fully.bg.h, amounts.backgroundHeightStretchAmount);
  S.ec.stretchBy(fully.bg.ec, amounts.edgeCornerStretchAmount);
  S.fc.stretchBy(fully.bg.fc, amounts.farCornerStretchAmount);
}

/** popOffEdge / popScale / popArrowAlpha（BackPanel.kt L370-390） */
function popOffEdge(startingVelocity) {
  S.s.stretchTo(0, startingVelocity * -0.8);
  S.m.stretchTo(0, startingVelocity * 200);
}
function popScale(startingVelocity) {
  S.px.snap(S.w.pos / 2);
  S.s.stretchTo(0, startingVelocity);
}
function popArrowAlpha(startingVelocity, springForce = null) {
  S.aa.stretchTo(0, startingVelocity, springForce);
}
function resetStretch() {
  S.ba.snap(1); S.y.snap(0); S.s.snap(1);
  S.m.snapToRestingPosition(); S.al.snapToRestingPosition(); S.ah.snapToRestingPosition();
  S.aa.snapToRestingPosition(); S.w.snapToRestingPosition(); S.h.snapToRestingPosition();
  S.ec.snapToRestingPosition(); S.fc.snapToRestingPosition();
}

/**
 * updateRestingArrowDimens（BackPanelController.kt L707-847 逐态分派）：
 * ① 11 维 setSpring ② 构造 restingParams ③ setRestingDimens(animate = !(FLUNG||COMMITTED))。
 */
function updateRestingArrowDimens() {
  const springsByState = {
    GONE: IND.entry.springs, ENTRY: IND.entry.springs,
    INACTIVE: IND.pre.springs, ACTIVE: IND.active.springs,
    FLUNG: IND.flung.springs, COMMITTED: IND.committed.springs,
    CANCELLED: { ba: S_CANCELLED_ALPHA },
  };
  setSpring(springsByState[state]);
  const s = state === 'ACTIVE' || state === 'FLUNG' ? IND.active.s
    : state === 'COMMITTED' ? IND.committed.s : IND.pre.s;
  const px = (state === 'GONE' || state === 'ENTRY' || state === 'INACTIVE' || state === 'CANCELLED')
    ? IND.pre.px : state === 'ACTIVE' ? IND.active.px : null;
  const ht = state === 'GONE' ? -DIMS.active.w
    : (state === 'ENTRY' || state === 'INACTIVE') ? IND.entry.ht
    : (state === 'FLUNG' || state === 'ACTIVE') ? IND.active.ht
    : state === 'CANCELLED' ? IND.cancelled.ht : null;
  const arrowDimens = (state === 'GONE' || state === 'ENTRY' || state === 'INACTIVE') ? IND.entry.arrow
    : state === 'ACTIVE' ? IND.active.arrow
    : state === 'FLUNG' ? IND.flung.arrow
    : state === 'COMMITTED' ? IND.committed.arrow : IND.cancelled.arrow;
  const backgroundDimens = (state === 'GONE' || state === 'ENTRY' || state === 'INACTIVE') ? IND.entry.bg
    : (state === 'ACTIVE' || state === 'FLUNG') ? IND.active.bg
    : state === 'COMMITTED' ? IND.committed.bg : IND.cancelled.bg;
  setRestingDimens({ ht, s, px, arrow: arrowDimens, bg: backgroundDimens },
    !(state === 'FLUNG' || state === 'COMMITTED'));
}

/** stretchEntryBackIndicator（Controller L604-619） */
function stretchEntryBackIndicator(progress, fully) {
  setStretch({
    horizontalTranslationStretchAmount: 0,
    arrowStretchAmount: E.arrowAngle(progress),
    backgroundWidthStretchAmount: E.entryWidth(progress),
    backgroundHeightStretchAmount: E.height(progress),
    backgroundAlphaStretchAmount: 1,
    arrowAlphaStretchAmount: IND.entry.arrow.alphaStep.get(progress).value,
    edgeCornerStretchAmount: E.edgeCorner(progress),
    farCornerStretchAmount: E.farCorner(progress),
  }, fully);
}

/** preThresholdWidthStretchAmount + stretchInactiveBackIndicator（Controller L590-635） */
let previousPreThresholdWidthInterpolator = 'entryWidth';
function preThresholdWidthStretchAmount(progress) {
  const isPastSlop = totalTouchDeltaInactive > TOUCH_SLOP;
  const key = isPastSlop
    ? (totalTouchDeltaInactive > 0 ? 'entryWidth' : 'entryWidthTowardsEdge')
    : previousPreThresholdWidthInterpolator;
  previousPreThresholdWidthInterpolator = key;
  return Math.max(0, E[key](progress));
}
function stretchInactiveBackIndicator(progress, fully) {
  setStretch({
    horizontalTranslationStretchAmount: 0,
    arrowStretchAmount: E.arrowAngle(progress),
    backgroundWidthStretchAmount: preThresholdWidthStretchAmount(progress),
    backgroundHeightStretchAmount: E.height(progress),
    backgroundAlphaStretchAmount: 1,
    arrowAlphaStretchAmount: IND.pre.arrow.alphaStep.get(progress).value,
    edgeCornerStretchAmount: E.edgeCorner(progress),
    farCornerStretchAmount: E.farCorner(progress),
  }, fully);
}

/** stretchActiveBackIndicator（Controller L568-586） */
function stretchActiveBackIndicator(progress, fully) {
  setStretch({
    horizontalTranslationStretchAmount: E.horizontal(progress),
    arrowStretchAmount: E.arrowAngle(progress),
    backgroundWidthStretchAmount: E.activeWidth(progress),
    backgroundAlphaStretchAmount: 1,
    backgroundHeightStretchAmount: 1,
    arrowAlphaStretchAmount: 1,
    edgeCornerStretchAmount: 1,
    farCornerStretchAmount: 1,
  }, fully);
}

/** setArrowStrokeAlpha（Controller L494-521）：Step<SpringForce> → popArrowAlpha */
function setArrowStrokeAlpha(gestureProgress) {
  const strokeAlphaProgress = (state === 'ENTRY' || state === 'INACTIVE') ? gestureProgress
    : (state === 'ACTIVE' || state === 'FLUNG' || state === 'COMMITTED') ? 1
    : 0;
  const indicator = state === 'ENTRY' ? IND.entry
    : state === 'INACTIVE' ? IND.pre : state === 'ACTIVE' ? IND.active : IND.pre;
  if (strokeAlphaProgress == null) return;
  const step = indicator.arrow.alphaSpring;
  if (!step) return;
  const v = step.get(strokeAlphaProgress);
  if (v.isNewState) popArrowAlpha(0, v.value);
}

/** setVerticalTranslation（Controller L523-535） */
function setVerticalTranslation(yOffset) {
  const maxYOffset = (EDGE_PANEL_H - 48) / 2;
  const yProgress = saturate(Math.abs(yOffset) / (maxYOffset * RUBBERBAND));
  const yPosition = E.vertical(yProgress) * maxYOffset * Math.sign(yOffset);
  S.y.stretchTo(yPosition);
}

/** fullScreenProgress（Controller L540-543）：分母 = min(屏宽,412)，不减 16 */
function fullScreenProgress(xTranslation) {
  return saturate((xTranslation - previousXTranslationOnActiveOffset) /
    Math.min(window.innerWidth, PROGRESS_THRESHOLD));
}
const staticThresholdProgress = (x) => saturate(x / STATIC_THRESHOLD);
const reactivationThresholdProgress = (totalTouchDelta) => saturate(totalTouchDelta / REACTIVATION_THRESHOLD);

/** convertVelocityToAnimationFactor（Controller L993-1006）+ smoothStep(0.5,1,|v|) */
function smoothStep(a, b, x) {
  const t = saturate((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function convertVelocityToAnimationFactor() {
  // computeCurrentVelocity(PX_PER_MS=1) → |xVelocity| px/ms；Web 取滑窗速度同域（px/s ÷ 1000）
  const v = Math.abs(velocityTracker.calculateVelocity() * PROGRESS_THRESHOLD / 1000);
  const factor = smoothStep(0.5, 1, v);
  return MIN_DURATION_ENTRY_BEFORE_ACTIVE_ANIMATION * factor +
    MAX_DURATION_ENTRY_BEFORE_ACTIVE_ANIMATION * (1 - factor);
}
/** isPastThresholdToActive（Controller L661-679） */
function isPastThresholdToActive(isPastThreshold, delay = null) {
  if (!isPastThreshold) { pastThresholdWhileEntryOrInactiveTime = 0; return false; }
  if (pastThresholdWhileEntryOrInactiveTime === 0) {
    pastThresholdWhileEntryOrInactiveTime = now();
    entryToActiveDelay = delay == null ? convertVelocityToAnimationFactor() : delay;
  }
  return (now() - pastThresholdWhileEntryOrInactiveTime) > entryToActiveDelay;
}

/** updateArrowStateOnMove（Controller L389-432）：INACTIVE/ACTIVE 门控全量同步 */
function updateArrowStateOnMove(yTranslation, xTranslation) {
  const isWithinYActivationThreshold = xTranslation * 2 >= yTranslation;
  const isPastStaticThreshold = xTranslation > STATIC_THRESHOLD;
  if (state === 'ENTRY') {
    if (isPastThresholdToActive(isPastStaticThreshold)) updateArrowState('ACTIVE');
  } else if (state === 'INACTIVE') {
    const isPastDynamicReactivationThreshold = totalTouchDeltaInactive >= REACTIVATION_THRESHOLD;
    if (isPastThresholdToActive(
      isPastStaticThreshold && isPastDynamicReactivationThreshold && isWithinYActivationThreshold,
      MIN_DURATION_INACTIVE_BEFORE_ACTIVE_ANIMATION,
    )) updateArrowState('ACTIVE');
  } else if (state === 'ACTIVE') {
    const isPastDynamicDeactivationThreshold = totalTouchDeltaActive <= DEACTIVATION_THRESHOLD;
    const isMinDurationElapsed = elapsedTimeSinceEntry() > MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION;
    const isPastAllThresholds = !isWithinYActivationThreshold || isPastDynamicDeactivationThreshold;
    if (isPastAllThresholds && isMinDurationElapsed) updateArrowState('INACTIVE');
  }
}

/** playWithBackgroundWidthAnimation（Controller L681-693）：宽度弹簧落定 → onEnd，否则 failsafe */
function playWithBackgroundWidthAnimation(onEnd, delay) {
  if (delay === 0) {
    updateRestingArrowDimens();
    if (!addAnimationEndListener(S.w, onEnd)) scheduleFailsafe();
  } else {
    later(() => playWithBackgroundWidthAnimation(onEnd, 0), delay);
  }
}

/**
 * updateArrowState（Controller L850-980 全分支）。backCallback 三语义在 Web 侧
 * 归 gestures.js（真关窗），此处仅维护 triggerBack 状态位与视觉形变/门控。
 */
let triggerBack = false;
function updateArrowState(newState, force = false) {
  if (!force && state === newState) return;
  previousState = state;
  state = newState;
  if (state === 'CANCELLED') triggerBack = false;
  else if (state === 'FLUNG' || state === 'COMMITTED') { if (previousState !== 'FLUNG') triggerBack = true; }
  else if (state === 'ENTRY' || state === 'INACTIVE') triggerBack = false;
  else if (state === 'ACTIVE') triggerBack = true;
  if (state === 'GONE') {
    cancelPending();
    updateRestingArrowDimens();
    if (el) el.style.visibility = 'hidden';
    document.body.classList.remove('back-pill-active');
    return;
  }
  if (state === 'ENTRY') {
    if (el) el.style.visibility = 'visible';
    document.body.classList.add('back-pill-active');
    updateRestingArrowDimens();
    gestureEntryTime = now();
  } else if (state === 'ACTIVE') {
    previousXTranslationOnActiveOffset = previousXTranslation;
    updateRestingArrowDimens();
    haptic('activate'); // performActivatedHapticFeedback
    popOffEdge(previousState === 'INACTIVE'
      ? POP_ON_INACTIVE_TO_ACTIVE_VELOCITY : POP_ON_ENTRY_TO_ACTIVE_VELOCITY);
  } else if (state === 'INACTIVE') {
    gestureInactiveTime = now();
    totalTouchDeltaInactive = DEACTIVATION_THRESHOLD;
    popOffEdge(POP_ON_INACTIVE_VELOCITY);
    haptic('deactivate'); // performDeactivatedHapticFeedback
    updateRestingArrowDimens();
  } else if (state === 'FLUNG') {
    // 真源：非 ACTIVE 进入 FLUNG 时补一次激活触觉（Controller L933-938）
    if (previousState !== 'ACTIVE') haptic('activate');
    later(() => popScale(POP_ON_FLING_VELOCITY), POP_ON_FLING_DELAY);
    later(() => updateArrowState('COMMITTED'), MIN_DURATION_FLING_ANIMATION);
    updateRestingArrowDimens();
  } else if (state === 'COMMITTED') {
    if (previousState === 'FLUNG') {
      updateRestingArrowDimens();
      later(() => updateArrowState('GONE'), MIN_DURATION_COMMITTED_AFTER_FLING_ANIMATION);
    } else {
      popScale(POP_ON_COMMITTED_VELOCITY);
      // onAlphaEndSetGoneStateListener.runnable（Controller L224-230）：
      // 80ms 后 updateRestingArrowDimens + 等 backgroundAlpha 弹簧落定 → GONE
      later(() => {
        updateRestingArrowDimens();
        if (!addAnimationEndListener(S.ba, onEndSetGoneStateListener)) scheduleFailsafe();
      }, MIN_DURATION_COMMITTED_ANIMATION);
    }
  } else if (state === 'CANCELLED') {
    const delay = Math.max(0, MIN_DURATION_CANCELLED_ANIMATION - elapsedTimeSinceEntry());
    playWithBackgroundWidthAnimation(onEndSetGoneStateListener, delay);
    const springForceOnCancelled = IND.cancelled.arrow.alphaSpring.get(0).value;
    popArrowAlpha(0, springForceOnCancelled);
  }
  wake();
}

/** baseY（Controller updateYStartPosition 权威推导）：箭头中心 y = max(touchY−64,64) 钳 [0,H] */
function baseY(touchY) {
  const y = Math.max(touchY - FINGER_OFFSET, MIN_ARROW_Y);
  return Math.max(0, Math.min(window.innerHeight, y));
}

/** handleMoveEvent（Controller L434-492）逐分支同构：增量累加 → 态机 → 进度分派 → α/纵向 */
function handleMoveEvent(xT, yOffset) {
  const xDelta = xT - previousXTranslation;
  previousXTranslation = xT;
  if (Math.abs(xDelta) > 0) {
    const isInSameDirection = Math.sign(xDelta) === Math.sign(totalTouchDeltaActive);
    // dynamicTriggerThresholdRange = 32..(-32)（deactivation getter 取负）→ 空区间，恒 false
    const isInDynamicRange = false;
    if (isInSameDirection || isInDynamicRange) totalTouchDeltaActive += xDelta;
    else { totalTouchDeltaActive = xDelta; touchDeltaStartX = xT; }
    totalTouchDeltaInactive = Math.max(totalTouchDeltaInactive + xDelta, -TOUCH_SLOP);
  }
  updateArrowStateOnMove(Math.abs(yOffset), xT);
  const gestureProgress = state === 'ACTIVE' ? fullScreenProgress(xT)
    : state === 'ENTRY' ? staticThresholdProgress(xT)
    : state === 'INACTIVE' ? reactivationThresholdProgress(totalTouchDeltaInactive) : null;
  if (gestureProgress != null) {
    const p = gestureProgress;
    if (state === 'ACTIVE') stretchActiveBackIndicator(p, IND.fullyStretched);
    else if (state === 'ENTRY') stretchEntryBackIndicator(p, IND.pre);
    else if (state === 'INACTIVE') stretchInactiveBackIndicator(p, IND.pre);
    // #191：ACTIVE 段喂 raw fullScreenProgress（CrossActivityBackAnimation L251 同构位）
    if (state === 'ACTIVE') velocityTracker.addPosition(performance.now(), p);
  }
  setArrowStrokeAlpha(gestureProgress);
  setVerticalTranslation(yOffset);
}

export const backPill = {
  init() {
    if (el) return;
    el = document.getElementById('backPill');
    arrow = document.getElementById('backPillArrow');
    if (!el || !arrow) return;
    arrow.setAttribute('viewBox', '0 0 48 48');
    arrow.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    state = 'GONE';
    el.style.visibility = 'hidden';
  },
  /** ACTION_DOWN + dragSlopExceeded → ENTRY（方向确认同步调用） */
  begin(gestureType, touchY) {
    if (!el) return;
    cancelPending();
    side = gestureType === 'EDGE_LEFT' ? 'left' : 'right';
    isLeftPanel = side === 'left';
    // arrowsPointLeft = isLayoutRtl（Controller L263）
    arrowsPointLeft = typeof document !== 'undefined' &&
      (document.documentElement.getAttribute('dir') === 'rtl' ||
        (typeof getComputedStyle === 'function' && getComputedStyle(document.documentElement).direction === 'rtl'));
    el.classList.toggle('right', side === 'right');
    previousState = state;
    state = 'GONE';
    // resetStretch（ACTION_DOWN 复位）
    resetStretch();
    previousXTranslation = 0; previousXTranslationOnActiveOffset = 0;
    totalTouchDeltaActive = 0; totalTouchDeltaInactive = 0; touchDeltaStartX = 0;
    pastThresholdWhileEntryOrInactiveTime = 0; entryToActiveDelay = 0;
    prevPreThresholdInterp = 'entryWidth';
    previousPreThresholdWidthInterpolator = 'entryWidth';
    commonAlphaSpringStep.reset(); commonAlphaInterpolatorStep.reset();
    entrySeeded = false;                   // 新手势：等待方向确认后的首个 progress 落位
    velocityTracker.resetTracking(); // #191：新手势速度采样复位
    startY = touchY;
    S.y.snap(baseY(touchY));
    updateArrowState('ENTRY', true);
  },
  /** 跟手进度（handleMoveEvent 同构）：xT = 提交方向投影位移（≥0）；dy = 手指纵向偏移 */
  progress(xT, dy) {
    if (!el || !['ENTRY', 'ACTIVE', 'INACTIVE'].includes(state)) return;
    handleMoveEvent(xT, dy);
    if (!entrySeeded) {
      entrySeeded = true;
      // Web 平台适配（AOSP 无对应逻辑，不伪装源码规则）：gestures.js 的
      // EDGE_CONFIRM_SLOP 门控把 pending 期间所有 move 丢弃，方向确认时才
      // begin() —— ENTRY 从 w=0 起步，仅靠弹簧 target 积分需数十毫秒才长出可见
      // 宽度；此时若被 pointercancel / 下拉面板接管打断，cancel() 把 target
      // 收 0，球「刚冒头就没了」。只 snap 宽度，其余十一维保留弹簧积分。
      S.w.snap(S.w.target);
    }
    wake();
  },
  /**
   * ACTION_UP 标准分派（Controller L291-350 逐分支）——§7.39 接线层统一入口。
   * @param {{flingDistance?:number, flingVelocity?:number, minFlingVelocity?:number,
   *          committed?:boolean}} ev 真源 isFlungAwayFromEdge 的两项由宿主按原始事件坐标注入
   * @returns {boolean} 分派后的 triggerBack 状态位
   */
  onActionUp(ev = {}) {
    if (!el || state === 'GONE') return triggerBack;
    const flung = (ev.flingDistance ?? 0) > MIN_FLING_DISTANCE &&
      (ev.flingVelocity ?? 0) > (ev.minFlingVelocity ?? 0);
    let next = 'CANCELLED', delay = 0, setTrigger = false;
    if (state === 'ENTRY') {
      // ENTRY: isFlungAwayFromEdge(endX) || previousXTranslation > staticTriggerThreshold → FLUNG
      if (flung || previousXTranslation > STATIC_THRESHOLD) next = 'FLUNG';
    } else if (state === 'INACTIVE') {
      if (flung) {
        // setTriggerBack(true) 在 updateArrowState 之外（Controller L306-311）
        next = 'FLUNG'; delay = MIN_DURATION_INACTIVE_BEFORE_FLUNG_ANIMATION; setTrigger = true;
      }
    } else if (state === 'ACTIVE') {
      if (previousState === 'ENTRY' && elapsedTimeSinceEntry() < MIN_DURATION_ENTRY_TO_ACTIVE_CONSIDERED_AS_FLING) {
        next = 'FLUNG';
      } else if (previousState === 'INACTIVE' && elapsedTimeSinceInactive() < MIN_DURATION_INACTIVE_TO_ACTIVE_CONSIDERED_AS_FLING) {
        next = 'COMMITTED'; delay = MIN_DURATION_ACTIVE_AFTER_INACTIVE_ANIMATION;
      } else {
        next = 'COMMITTED';
      }
    }
    // Web 接线层门控（Controller 无对应物，如实登记）：宿主业务判定不触发返回时，
    // 真源提交侧分派（triggerBack=true）与业务冲突 → 收 CANCELLED，避免「球收了页面没退」。
    if (ev.committed === false && (next === 'FLUNG' || next === 'COMMITTED')) {
      next = 'CANCELLED'; delay = 0; setTrigger = false;
    }
    if (setTrigger) triggerBack = true;
    if (delay) later(() => updateArrowState(next), delay);
    else updateArrowState(next);
    return triggerBack;
  },
  /** ACTION_UP 提交侧（兼容入口，四通道既有契约）→ onActionUp({committed:true}) */
  commit() {
    return this.onActionUp({ committed: true });
  },
  /** ACTION_UP 取消侧 → onActionUp({committed:false})（含 cancelled 专属形变与最小动画时长） */
  cancel() {
    return this.onActionUp({ committed: false });
  },
  /** ACTION_CANCEL（Controller L350-356）：别的组件拦截手势 → 立即 GONE，最小动静 */
  interrupt() {
    if (!el || state === 'GONE') return;
    cancelPending();
    updateArrowState('GONE');
  },
  /** v9.22 #191：归一化进度速度（progress/s） */
  calculateVelocity() {
    return velocityTracker.calculateVelocity();
  },
  get state() { return state; },
  get triggerBack() { return triggerBack; },
};

// 调试钩子（window.__qsDebug 同款范式，不影响生产逻辑）
if (typeof window !== 'undefined' && !window.__backPillDebug) {
  window.__backPillDebug = () => ({
    state, previousState, triggerBack,
    vel: velocityTracker.calculateVelocity(),
    samples: velocityTracker.samples.length,
    firstT: velocityTracker.samples[0]?.t ?? null,
    lastT: velocityTracker.samples[velocityTracker.samples.length - 1]?.t ?? null,
    totalTouchDeltaActive, totalTouchDeltaInactive,
    previousXTranslationOnActiveOffset,
    haptics: hapticCount, animEndListeners: animEndListeners.length, failsafe: !!failsafeId,
  });
}
