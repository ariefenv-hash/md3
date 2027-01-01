/**
 * §7.39 · #42 预测性返回 pill —— A17 真源全量同步锚定
 * （aosp17_truth_snapshot.zip：BackPanel.kt / BackPanelController.kt /
 *   EdgePanelParams.kt / shade/dimens.xml 逐分支对账）
 *
 * 本轮重锚性质：旧 ⑥⑧⑰⑲ 把项目实现锚成「权威/同构」，实际锚错了真源层
 * （分母 −16、committed 0.85 资源层、仅 2/11 维 spring 分派、五态态机）。
 * 现全部改为按 Kotlin 态机执行路径正向锚 + 负向守护。
 */
import { describe, test, expect, vi } from 'vitest';
import { backPill } from '../aosp-desktop/js/back-pill.js';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(repoRoot, p), 'utf8');

describe('§7.39 A17 pill：七态定量（EdgePanelParams.kt + dimens.xml + BackPanelController.kt 权威值）', () => {
  const js = src('aosp-desktop/js/back-pill.js');

  test('① 六态 dimens（dimens.xml 逐值）+ committed 跟 Kotlin 态机层 0.86f', () => {
    expect(js).toContain("entry: { w: 0, h: 48, ec: 6, fc: 6, m: 4, s: 0.98, al: 8.6, ah: 5, aa: 0, ba: 1 }");
    expect(js).toContain("pre: { w: 51, h: 46, ec: 16, fc: 20, m: 4, s: 0.98, al: 8, ah: 5.6, aa: 1, ba: 1 }");
    expect(js).toContain("active: { w: 48, h: 48, ec: 24, fc: 24, m: 14, s: 1, al: 6.4, ah: 7.2, aa: 1, ba: 1 }");
    expect(js).toContain("stretch: { w: 60, h: 48, ec: 24, fc: 24, m: 18, s: 1, al: 5.6, ah: 8, aa: 1, ba: 1 }");
    expect(js).toContain("cancelled: { w: 0, h: 48, ec: 6, fc: 6, m: 4, s: 0.98, al: 12, ah: 0, aa: 0, ba: 0 }");
    // EdgePanelParams.kt committedIndicator = activeIndicator.copy(scale = 0.86f)
    expect(js).toMatch(/committed: \{[^}]*s: 0\.86,/);
    expect(js).not.toMatch(/committed: \{[^}]*s: 0\.85,/);
    expect(js).toContain('dimens.xml:103 的 0.85 为资源层保留值、全快照无 Kotlin 消费点');
  });

  test('② 插值器 = PathInterpolator 源码控制点（EdgePanelParams.kt L157-165，8 组独立 + 1 组复用）', () => {
    expect(js).toContain("entryWidth: [0.19, 1.27, 0.71, 0.86]");
    expect(js).toContain("entryWidthTowardsEdge: [1.0, -3.0, 1.0, 1.2]");
    expect(js).toContain("arrowAngle: [0.19, 1.27, 0.71, 0.86]");
    expect(js).toContain("activeWidth: [0.7, -0.24, 0.48, 1.21]");
    expect(js).toContain("horizontal: [0.2, 1.0, 1.0, 1.0]");
    expect(js).toContain("farCorner: [0.03, 0.19, 0.14, 1.09]");
    expect(js).toContain("edgeCorner: [0.0, 1.11, 0.85, 0.84]");
    expect(js).toContain("height: [1.0, 0.05, 0.9, -0.29]");
    expect(js).toContain("vertical: [0.5, 1.15, 0.41, 0.94]");
  });

  test('③ 弹簧常量池 = createSpring(stiffness,dampingRatio) 源码值（含 §7.39 逐态补齐）', () => {
    expect(js).toContain('width: [450, 0.65]');
    expect(js).toContain('height: [1500, 0.45]');
    expect(js).toContain('edgeCorner: [150, 0.5]');
    expect(js).toContain('farCorner: [300, 0.5]');
    expect(js).toContain('margin: [800, 0.76]');
    expect(js).toContain('vertical: [30000, 1]');
    expect(js).toContain('scaleCommit: [5700, 1]');
    expect(js).toContain('bgAlphaCommit: [1400, 1]');
    expect(js).toContain('bgAlphaCancel: [450, 1]');
    // 逐态专属（旧版全程用 entry 池）
    expect(js).toContain('const S_ACTIVE_ARROW = [1500, 0.29]');
    expect(js).toContain('const S_FLUNG_COMMITTED = [10000, 1]');
    expect(js).toContain('const S_FLUNG_ARROW = [850, 0.46]');
    expect(js).toContain('const S_ACTIVE_WIDTH = [850, 0.75]');
    expect(js).toContain('const S_ACTIVE_HEIGHT = [10000, 1]');
    expect(js).toContain('const S_ACTIVE_MARGIN = [1000, 0.8]');
    expect(js).toContain('const S_ACTIVE_SCALE = [325, 0.55]');
    expect(js).toContain('const S_PRE_ARROW = [100, 0.6]');
    expect(js).toContain('const S_PRE_WIDTH = [650, 1]');
    expect(js).toContain('const S_PRE_FAR = [300, 1]');
    expect(js).toContain('const S_PRE_EDGE = [250, 0.5]');
    expect(js).toContain('const S_PRE_MARGIN = [6000, 1]');
    expect(js).toContain('const S_CORNER_ACTIVE_EDGE = [2600, 0.855]');
    expect(js).toContain('const S_CORNER_ACTIVE_FAR = [1200, 0.30]');
  });

  test('④ 阈值 / 时序 / popping 常量（dimens.xml + BackPanelController.kt L60-79）', () => {
    expect(js).toContain('const FINGER_OFFSET = 64');
    expect(js).toContain('const STATIC_THRESHOLD = 16');
    expect(js).toContain('const PROGRESS_THRESHOLD = 412');
    expect(js).toContain('const REACTIVATION_THRESHOLD = 32');
    expect(js).toContain('const DEACTIVATION_THRESHOLD = -32');
    expect(js).toContain('const RUBBERBAND = 15');
    expect(js).toContain('const EDGE_PANEL_H = 268');
    expect(js).toContain('const MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION = 300');
    expect(js).toContain('const MIN_DURATION_FLING_ANIMATION = 160');
    expect(js).toContain('const POP_ON_ENTRY_TO_ACTIVE_VELOCITY = 4.5');
    expect(js).toContain('const POP_ON_INACTIVE_VELOCITY = -1.5');
    expect(js).toContain('const COMMON_ARROW_ALPHA_THRESHOLD = 0.165');
    expect(js).toContain('const COMMON_ARROW_ALPHA_FACTOR = 1.05');
  });

  test('⑤ stretchBy = resting + amount×(final−resting)（BackPanel.kt 同构）+ preThreshold 三分支', () => {
    expect(js).toMatch(/stretchBy\(finalPosition, amount\) \{\s*\n\s*this\.target = this\.resting \+ amount \* \(\(finalPosition \?\? 0\) - this\.resting\);/);
    expect(js).toMatch(/S\.w\.stretchBy\(fully\.bg\.w, amounts\.backgroundWidthStretchAmount\)/);
    expect(js).toMatch(/S\.m\.stretchBy\(fully\.ht, amounts\.horizontalTranslationStretchAmount\)/);
    expect(js).toMatch(/totalTouchDeltaInactive > 0 \? 'entryWidth' : 'entryWidthTowardsEdge'/);
    expect(js).toMatch(/: previousPreThresholdWidthInterpolator;/);
  });

  test('⑥ 进度映射 = Controller L540-543 权威式：分母 min(屏宽,412) 不减 16 + activeOffset 记录', () => {
    expect(js).toMatch(/const staticThresholdProgress = \(x\) => saturate\(x \/ STATIC_THRESHOLD\)/);
    expect(js).toMatch(/\(xTranslation - previousXTranslationOnActiveOffset\) \/\s*\n\s*Math\.min\(window\.innerWidth, PROGRESS_THRESHOLD\)/);
    expect(js).toContain('previousXTranslationOnActiveOffset = previousXTranslation;');
    // 负向守护：旧版 −16 公式不得回潮
    expect(js).not.toMatch(/\(xT - STATIC_THRESHOLD\) \/ Math\.max\(thr - STATIC_THRESHOLD, 1\)/);
  });

  test('⑦ 七态态机 + INACTIVE/ACTIVE 门控 + Step 门控（Controller L389-432 / L1102-1154）', () => {
    expect(js).toContain("const springsByState = {");
    expect(js).toContain("INACTIVE: IND.pre.springs, ACTIVE: IND.active.springs,");
    expect(js).toContain("FLUNG: IND.flung.springs, COMMITTED: IND.committed.springs,");
    expect(js).toMatch(/function updateArrowStateOnMove\(yTranslation, xTranslation\)/);
    expect(js).toContain('const isPastDynamicDeactivationThreshold = totalTouchDeltaActive <= DEACTIVATION_THRESHOLD;');
    expect(js).toContain('const isMinDurationElapsed = elapsedTimeSinceEntry() > MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION;');
    expect(js).toContain("const isPastDynamicReactivationThreshold = totalTouchDeltaInactive >= REACTIVATION_THRESHOLD;");
    expect(js).toMatch(/class Step \{/);
    expect(js).toContain('this.lowerFactor = 2 - factor;');
    expect(js).toContain('const hasCrossedUpperBound = progress > this.threshold * this.factor;');
    // 负向守护：连续 ramp 不是真源
    expect(js).not.toMatch(/p > 0\.165 \? 1 : p \* \(1 \/ 0\.165\)/);
    expect(js).not.toMatch(/state === 'ENTRY' && xT > STATIC_THRESHOLD/);
  });

  test('⑧ 收尾分派（Controller L850-980）：COMMITTED popScale / FLUNG 延时 / CANCELLED 最小时长 / ACTION_CANCEL→GONE', () => {
    expect(js).toMatch(/function updateArrowState\(newState, force = false\)/);
    expect(js).toContain('popScale(POP_ON_COMMITTED_VELOCITY)');
    expect(js).toContain("later(() => updateArrowState('COMMITTED'), MIN_DURATION_FLING_ANIMATION)");
    expect(js).toContain('const delay = Math.max(0, MIN_DURATION_CANCELLED_ANIMATION - elapsedTimeSinceEntry());');
    expect(js).toContain('popArrowAlpha(0, springForceOnCancelled)');
    expect(js).toMatch(/interrupt\(\) \{[\s\S]*?cancelPending\(\);[\s\S]*?updateArrowState\('GONE'\)/);
  });

  test('⑨ 垂直橡皮筋 + #140 权威钳位（Controller L523-535 / L695-699）', () => {
    expect(js).toContain('const maxYOffset = (EDGE_PANEL_H - 48) / 2;');
    expect(js).toMatch(/Math\.abs\(yOffset\) \/ \(maxYOffset \* RUBBERBAND\)/);
    expect(js).toContain('const y = Math.max(touchY - FINGER_OFFSET, MIN_ARROW_Y);');
    expect(js).toContain('Math.max(0, Math.min(window.innerHeight, y))');
  });

  test('⑰ setSpring 11 维按态分派（BackPanel.kt L428-447 `?.let` 沿用语义）', () => {
    expect(js).toMatch(/function setSpring\(springs\)/);
    expect(js).toContain('const map = { al: S.al, ah: S.ah, aa: S.aa, ba: S.ba, w: S.w, h: S.h,');
    expect(js).toContain("if (sp && map[k]) map[k].set(...sp);");
    expect(js).toContain('function updateRestingArrowDimens()');
    expect(js).toContain('setSpring(springsByState[state]);');
    // 负向守护：旧版只切 ec/fc 两维
    expect(js).not.toContain('function applyCornerSpring(');
    expect(js).not.toContain('S.w.target = DIMS.entry.w + wInterp(p)');
  });

  test('⑩ 解析弹簧积分 + 收尾回 GONE + edge/far 四角分离 + scalePivotX + min(α)', () => {
    expect(js).toMatch(/this\.k \* \(this\.target - this\.pos\) - this\.c \* 2 \* Math\.sqrt\(this\.k\) \* this\.v/);
    expect(js).toContain('const n = Math.max(1, Math.ceil(dt / (1 / 240)));');
    expect(js).toMatch(/state === 'COMMITTED' \|\| state === 'CANCELLED'/);
    expect(js).toMatch(/`\$\{ec\}px \$\{fc\}px \$\{fc\}px \$\{ec\}px`/);
    expect(js).toMatch(/`\$\{fc\}px \$\{ec\}px \$\{ec\}px \$\{fc\}px`/);
    expect(js).toContain('el.style.transformOrigin = `${S.px.pos}px 50%`;');
    expect(js).toContain('arrow.style.opacity = String(ba > 0.001 ? Math.min(aa, ba) / ba : 0);');
    expect(js).toContain('const arrowPointsAwayFromEdge = arrowsPointLeft === left;');
  });
  test('⑳ ACTION_UP 标准入口 onActionUp（Controller L291-350 四分支）+ 接线层门控', () => {
    expect(js).toContain('const MIN_FLING_DISTANCE = TOUCH_SLOP * 3;');
    expect(js).toMatch(/onActionUp\(ev = \{\}\) \{/);
    expect(js).toMatch(/\(ev\.flingDistance \?\? 0\) > MIN_FLING_DISTANCE/);
    expect(js).toContain('if (flung || previousXTranslation > STATIC_THRESHOLD) next = \'FLUNG\';');
    expect(js).toContain('delay = MIN_DURATION_INACTIVE_BEFORE_FLUNG_ANIMATION; setTrigger = true;');
    expect(js).toContain('elapsedTimeSinceEntry() < MIN_DURATION_ENTRY_TO_ACTIVE_CONSIDERED_AS_FLING');
    expect(js).toContain('elapsedTimeSinceInactive() < MIN_DURATION_INACTIVE_TO_ACTIVE_CONSIDERED_AS_FLING');
    expect(js).toContain("if (ev.committed === false && (next === 'FLUNG' || next === 'COMMITTED'))");
    expect(js).toContain('return triggerBack;');
    // commit/cancel 复用标准入口（防两套分派回潮）
    expect(js).toContain('return this.onActionUp({ committed: true });');
    expect(js).toContain('return this.onActionUp({ committed: false });');
    expect(js).not.toMatch(/commit\(\) \{[\s\S]{0,500}if \(state === 'ENTRY' \|\| state === 'INACTIVE'\)/);
  });
  test('㉑ 末区真源同步：触觉 / 弹簧落定监听 / failsafe / alpha 收尾链', () => {
    // performActivated/DeactivatedHapticFeedback（Controller L968-980）
    expect(js).toMatch(/haptic\('activate'\); \/\/ performActivatedHapticFeedback/);
    expect(js).toContain("haptic('deactivate'); // performDeactivatedHapticFeedback");
    expect(js).toMatch(/previousState !== 'ACTIVE'\) haptic\('activate'\)/);
    expect(js).toContain('typeof navigator.vibrate');
    // addAnimationEndListener + scheduleFailsafe / onFailsafe（Controller L1008-1023）
    expect(js).toContain('function addAnimationEndListener(spring, onEnd)');
    expect(js).toContain('function scheduleFailsafe()');
    expect(js).toContain("failsafeId = later(() => updateArrowState('GONE', true), FAILSAFE_DELAY_MS);");
    expect(js).toContain('function cancelFailsafe()');
    expect(js).toContain('function onEndSetGoneStateListener()');
    // tick 落定分派（Choreographer 同构位）
    expect(js).toMatch(/if \(l\.spring\.settled\(\)\) \{ animEndListeners\.splice\(i, 1\); l\.onEnd\(\); \}/);
    // playWithBackgroundWidthAnimation 真源：落定监听优先，仅加不上才 failsafe
    expect(js).toContain('if (!addAnimationEndListener(S.w, onEnd)) scheduleFailsafe();');
    expect(js).not.toContain('later(onEnd, FAILSAFE_DELAY_MS)');
    // COMMITTED 非 FLUNG 的 onAlphaEndSetGoneStateListener.runnable
    expect(js).toContain('if (!addAnimationEndListener(S.ba, onEndSetGoneStateListener)) scheduleFailsafe();');
    expect(js).not.toContain("later(() => updateArrowState('GONE'), MIN_DURATION_COMMITTED_ANIMATION)");
    // cancelAllPendingAnimations 同构：清监听
    expect(js).toContain('animEndListeners.length = 0;');
    // debug 钩子可观测
    expect(js).toContain('haptics: hapticCount');
  });
});

describe('§7.39 pill：视图/挂钩/压制', () => {
  const html = src('aosp-desktop/index.html');
  const css = src('aosp-desktop/css/base.css');
  const gest = src('aosp-desktop/js/gestures.js');
  const main = src('aosp-desktop/js/main.js');

  test('⑪ DOM：#backPill + 箭头 svg（viewBox 8×6 preserveAspectRatio none / path M7,1 L1,3 L7,5）', () => {
    expect(html).toContain('<div id="backPill" aria-hidden="true">');
    expect(html).toMatch(/<svg id="backPillArrow" viewBox="0 0 8 6" preserveAspectRatio="none"><path d="M7,1 L1,3 L7,5"\/><\/svg>/);
  });

  test('⑫ 颜色/描边：bg secondaryContainer / 箭头 onSecondaryContainer / stroke 4dp square cap / non-scaling-stroke / z 12001', () => {
    expect(css).toMatch(/#backPill \{[^]*?background: var\(--md-secondary-container\);/s);
    expect(css).toMatch(/stroke: var\(--md-on-secondary-container\);/);
    expect(css).toMatch(/stroke-width: 4px;\s*\/\* navigation_edge_arrow_thickness 4dp \*\//);
    expect(css).toMatch(/stroke-linecap: square;\s*\/\* BackPanel arrowPaint SQUARE cap \*\//);
    expect(css).toMatch(/vector-effect: non-scaling-stroke;/);
    expect(css).toMatch(/z-index: 12001;/);
  });

  test('⑬ 弃自创样式：pill 激活期压制 edge-indicator 本体与 ::after 光环', () => {
    expect(css).toMatch(/body\.back-pill-active \.edge-indicator \{\s*\n\s*opacity: 0 !important;\s*\n\s*animation: none;/);
    expect(css).toMatch(/body\.back-pill-active \.edge-indicator::after \{\s*\n\s*opacity: 0;/);
  });

  test('⑭ 手势链挂钩：begin / progress / commit / cancel / interrupt（ACTION_CANCEL 同构）', () => {
    expect(gest).toContain("import { backPill, ProgressVelocityTracker } from './back-pill.js';");
    expect(gest).toMatch(/activateEdgeBackChannel\(\)[\s\S]*?backPill\.begin\(state\.gestureType, state\.drag\.startY\);/);
    const edgeBlock = gest.slice(gest.indexOf('// ---------- 边缘拖拽 → 返回上级 / 关闭 ----------'), gest.indexOf('if (overlayBackDrag && ovBack) {', gest.indexOf('// ---------- 边缘拖拽')));
    expect(edgeBlock).toContain('backPill.progress(');
    expect(gest).toMatch(/if \(isCommitOv\) \{ ovBack\.commitGesture\(vRel\); backPill\.commit\(\); \}/);
    expect(gest).toMatch(/else \{ ovBack\.cancelGesture\(vRel\); backPill\.cancel\(\); \}/);
    expect(gest).toMatch(/if \(isCommitPb\) backPill\.commit\(\); else backPill\.cancel\(\);/);
    expect(gest).toMatch(/if \(isCommit\) \{\s*\n\s*backPill\.commit\(\);/);
    expect(gest).toContain('backPill.interrupt(); // §7.39 ACTION_CANCEL 同构');
    // 根页面主通道：ACTION_UP 标准分派接入（§7.39 接线层统一）
    expect(gest).toContain('const pillActionUp = (committed) => backPill.onActionUp({');
    expect(gest).toContain('flingDistance: rawDx,');
    expect(gest).toContain('minFlingVelocity: DISMISS_VEL,');
    expect(gest).toMatch(/if \(isCommitRoot\) \{\s*\n\s*pillActionUp\(true\);/);
    expect(gest).toContain('pillActionUp(false);');
  });

  test('⑮ main 接线：backPill.init() 于 init 序列（initTileBounce 后）', () => {
    expect(main).toContain("import { backPill } from './back-pill.js';");
    expect(main).toMatch(/initTileBounce\(\);[\s\S]*?backPill\.init\(\);/);
  });

  test('⑯ v7.49 自创语言退役防回潮', () => {
    expect(gest).not.toMatch(/backPill[\s\S]{0,40}scale\(1\.15\)/);
    expect(src('aosp-desktop/js/back-pill.js')).not.toContain('backdrop-filter');
  });

  test('⑰ 方向确认帧补回 pending 丢弃位移（Web 平台适配，源码无对应逻辑）', () => {
    const bp = src('aosp-desktop/js/back-pill.js');
    expect(bp).toContain('let entrySeeded = false;');
    expect(bp).toMatch(/entrySeeded = false;\s*\/\/ 新手势/);
    expect(bp).toMatch(/if \(!entrySeeded\) \{[\s\S]{0,1400}S\.w\.snap\(S\.w\.target\)/);
    expect(bp).not.toMatch(/for \(const s of Object\.values\(S\)\) s\.snap\(s\.target\)/);
    expect(bp).toContain('Web 平台适配（AOSP 无对应逻辑，不伪装源码规则）');
    expect(gest).toMatch(/activateEdgeBackChannel\(\)[\s\S]*?backPill\.begin\(state\.gestureType, state\.drag\.startY\);/);
  });

  test('⑱ 三处 Web 适配实证修复：弹簧子步稳定化 / 箭头 Canvas.drawPath 同构 / 收窄 snap', () => {
    const bp = src('aosp-desktop/js/back-pill.js');
    expect(bp).toContain('const n = Math.max(1, Math.ceil(dt / (1 / 240)));');
    expect(bp).toMatch(/this\.k \* \(this\.target - this\.pos\) - this\.c \* 2 \* Math\.sqrt\(this\.k\) \* this\.v/);
    expect(bp).toMatch(/function arrowPathD\(al, ah\)/);
    expect(bp).toContain("arrow.setAttribute('viewBox', '0 0 48 48');");
    expect(bp).toContain("pathEl.setAttribute('d', arrowPathD(S.al.pos, S.ah.pos));");
  });

  test('⑲ committed scale 0.86f + arrowHeight 半高语义（BackPanel.kt calculateArrowPath）', () => {
    const bp = src('aosp-desktop/js/back-pill.js');
    expect(bp).toMatch(/committed: \{[^}]*s: 0\.86,/);
    expect(bp).not.toMatch(/committed: \{[^}]*s: 0\.85,/);
    expect(bp).toContain('const h = Math.max(0, ah); // 权威 arrowHeight = 半高（center → top）');
    expect(bp).toContain('const ya = (cy - h).toFixed(2);');
    expect(bp).toContain('const yb = (cy + h).toFixed(2);');
    expect(bp).toContain('arrowPath.moveTo(dx, -dy); arrowPath.lineTo(0f, 0f); arrowPath.lineTo(dx, dy)');
  });

  test('⑰ 行为级：确认帧 progress 后首帧即有可见宽度，无需等弹簧积分', () => {
    const el = document.createElement('div'); el.id = 'backPill';
    const ar = document.createElement('div'); ar.id = 'backPillArrow';
    document.body.appendChild(el); document.body.appendChild(ar);
    const rafs = [];
    const nowSpy = vi.spyOn(performance, 'now').mockReturnValue(0);
    vi.stubGlobal('requestAnimationFrame', (cb) => { rafs.push(cb); return rafs.length; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    try {
      backPill.init();
      backPill.begin('EDGE_LEFT', 300);
      backPill.progress(10, 0);
      const q = rafs.slice(); rafs.length = 0;
      q.forEach((cb) => cb(16));
      expect(parseFloat(el.style.width)).toBeGreaterThan(30);
      expect(el.style.visibility).toBe('visible');
      expect(backPill.state).toBe('ENTRY');
    } finally {
      vi.unstubAllGlobals();
      nowSpy.mockRestore();
      el.remove(); ar.remove();
    }
  });
});
