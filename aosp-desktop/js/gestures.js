// ==================== gestures.js — 全局手势系统 ====================
//
// 支持三种手势:
//   1. BOTTOM  — 从屏幕底部上滑 → 关闭应用
//   2. EDGE_LEFT  — 从左边缘右滑 → 返回上级 / 关闭应用
//   3. EDGE_RIGHT — 从右边缘左滑 → 返回上级 / 关闭应用

import { state } from './state.js';
import { isReduceMotionActive, watchReduceMotion, REDUCE_MOTION_QUERY } from './aosp/a11y-settings.js';
import { dom } from './dom.js';
import {
  BOTTOM_TRIGGER,
  EDGE_TRIGGER_WIDTH,
  MIN_PREVIEW_SCALE,
  MAX_DRAG_RATIO,
  DISMISS_DIST_RATIO,
  DISMISS_VEL,
  FLICK_VEL,
  SCALE_VEL_SCALE,
  SUBPAGE_TY_GAIN,
  SUBPAGE_TY_MAX,
  EDGE_CONFIRM_SLOP,
} from './config.js';
import { clamp, pbDecelerate } from './utils.js';
import { initialApps } from './apps-data.js';
import { getAppPreviewContentHTML } from './recent-preview.js'; // A17 TaskSnapshot 语义的邻应用内容快照（三级来源，零脚本零第二实例）
import { startLoop, openApp, closeApp, isParallelAnimationActive, retargetRadialField, scheduleGestureRender, flushGestureRender, clearPendingSwitchRebound } from './app-window.js';
import { openRecentApps, getRecentAppsList } from './recent-apps.js';
// #98 屏幕固定：pinned 态手势冻结判定（状态机单例，零环依赖）
import { pinCtl } from './screen-pinning.js';
import { OPEN_PARAMS } from './spring.js';
import { popSubPage } from './page-stack.js';
import { isPullPanelsActive } from './pull-down-gesture.js';
import { isSideBubbleActive } from './sidebubble.js'; // v10.56 #253：三段手势侧边栏接管期让位查询（与 isPullPanelsActive 同构早退先例，零环依赖）
import { findActiveOverlayBack } from './overlay-registry.js';
// v7.28 预览式返回：iframe 应用 PB 路由 + 模块应用页内返回消费器
import { getActivePBTarget, pbSend } from './iframe-pb.js';
import { getActiveModuleBack } from './module-back.js';
import { backPill, ProgressVelocityTracker } from './back-pill.js'; // v8.21 #42：A17 预测性返回 pill（小球跟手/圆角变换）
// #146 二期：AOSP 预测性返回容器变换（BackAnimationSpec 全家桶，pill 之外的另一半）
import { BackTransformation, dismissAppForSysUi } from './aosp/back-animation.js';
// v9.22 #191 差异 2/3：wm.shell.back 背景层 + 状态栏外观联动（BackAnimationBackground 逐字移植）
import { BackAnimationBackground, hslToRgb } from './aosp/back-animation.js';
// #146 四期：FlingOnBackAnimationCallback —— 松手 commit 后 progress 摩擦滑行（FlingAnimation
// friction=6），滑行全程继续发进度回调驱动容器变换，结束才真关窗（松手不瞬跳收场）
import { FlingOnBackAnimationCallback, LINEAR } from './aosp/fling-back-callback.js';
import { getPalette } from './wallpaper.js';

let dragStartTime = 0;
let isRecentPauseTriggered = false;

// v9.22 #191 差异 1：根页面边缘返回松手判定的速度通道阈值 —— 归一化进度速度（progress/s）。
// 换算源：既有像素口径 400px/s 在权威 412dp 阈值处的等效 progress/s = 400/(412−16) ≈ 1.01
// ——在 412dp 阈值屏宽处与旧行为严格等值，窄视口（thr=min(w,412)）不再随屏宽漂移
// （#191 差异 1 诉求：平板/手机两种模拟宽度下松手灵敏度一致）。
// AOSP 同域锚：ProgressVelocityTracker.kt 输出单位即 progress/s；
// CrossActivityBackAnimation.kt L582-583 MAX_FLING_VELOCITY=1000f / DEFAULT_FLING_VELOCITY=120f
// （spring 单位=progress×100）为同域常量，非 commit 阈值，不冒充锚。
const COMMIT_PROGRESS_VELOCITY = 400 / (412 - 16);

/**
 * v9.22 #191 差异 3：BackAnimationBackground 单例（BackAnimationBackground.java 逐字移植）。
 * StatusBarCustomizer 对应物：appearanceLight（APPEARANCE_LIGHT_STATUS_BARS，背景亮→深色图标）
 * ↔ body.back-sysui-light-icons 类（css/base.css 深色图标规则，hsl(--md-h) 令牌系）。
 */
const backBackground = new BackAnimationBackground({
  customizeStatusBarAppearance(region) {
    document.body.classList.toggle('back-sysui-light-icons', !!(region && region.appearanceLight));
  },
});
/** 壁纸主色 → 背景层颜色（getBackgroundColor 权威链 L167-173：entering target 的
 * taskDescription.backgroundColor；md3 entering = 桌面 → 壁纸主色，#191 差异 3 建议口径）。
 * palette.primary 为 HSL 三元组（取色管线 tonalize 产物），默认色相 215（取色默认科技蓝）。
 */
function backBackgroundColor() {
  const pal = getPalette();
  const [h, s, l] = (pal && pal.primary) || [215, 80, 25];
  const [r, g, b] = hslToRgb(h, s, l);
  return { r, g, b };
}

// 分屏会话期间主窗口关闭，底部上滑走独立的分屏退出通道（跟手 → 松手退出/回弹）
let splitDragMode = false;
// v7.6：边缘手势命中 page-like 全屏页 —— 本次拖拽不驱动窗口，交给注册表 def 接管
// v7.8：具体浮层改查注册表（overlay-registry.js），gestures 不再认识任何具体 overlay
let overlayBackDrag = false;
let ovBack = null;
// v7.28 页内预览返回拖拽目标：{kind:'iframe', win} | {kind:'module', def}
let pbDrag = null;
// v7.49 边缘手势确认门控：onDown 命中边缘区只登记「pending」，首次 move 以横向
// 位移主导确认后才真正激活预览（指示条高亮 / beginGesture / 跟手渲染）。
// 按下即激活曾把「按下边缘附近的滚动/点按」误渲染成返回预览帧，与滚动仲裁的
// pointercancel 竞争时表现为预览帧闪现；垂直主导则主动放弃手势让位滚动。
let edgeConfirmed = false;
// v7.49 可拖拽交互控件选择器：按下命中其内时不激活手势 —— 控件自身的拖拽跟随
// （开关球 1:1 跟手 / 滑杆）与边缘手势共存时互相抢 pointer 流，拖拽中断
const INTERACTIVE_DRAG_SELECTOR = '.md3-switch, .m3-slider-root, .md-fs-thumb, input[type="range"]';
// 热区 ∩ 控件让位（2026-12-13 全面审计）：底部触发带与左右边缘触发带为早期「打断更灵敏」
// 放大过，落在其中的原生控件会被 window 级 pointer 流抢走拖拽/点击中间态。
// 只在「命中放大热区 且 命中真实控件」时豁免，空白区灵敏度与 forcedType 手势条通道零改动。
const INTERACTIVE_CONTROL_SELECTOR =
  'button, input, select, textarea, a, [role="button"], [data-ripple], .md3-btn, .qs-tile-pill, .noti-card';
function inEnlargedGestureZone(x, y) {
  const w = window.innerWidth, h = window.innerHeight;
  return y > h - BOTTOM_TRIGGER || x < EDGE_TRIGGER_WIDTH || x > w - EDGE_TRIGGER_WIDTH;
}

// #146 二期：ST1 dismissApp 容器变换 spec（BackAnimationSpecForSysUi.dismissAppForSysUi：
// floating 8dp/8dp/minScale 0.8）。displayMetricsProvider 惰性取窗尺寸（每帧取新）；
// density=1 —— px=dp 惯例同 back-pill.js 十维全谱。result 复用同实例（BackTransformation
// 源码注释「mutable for performance reasons」）。
const backTr = new BackTransformation();
const backSpec = dismissAppForSysUi(() => ({
  widthPixels: window.innerWidth,
  heightPixels: window.innerHeight,
  density: 1,
}));

// ==================== #146 四期：根页面 commit fling 滑行（FlingOnBackAnimationCallback 接线） ====================
//
// AOSP 语义（FlingOnBackAnimationCallback.kt）：松手 commit（onBackInvoked）≠ 立即完成 ——
// 起 FlingAnimation（friction=6，startValue = 插值后 progress×100，startVelocity =
// VelocityTracker xVelocity 同域），滑行全程每帧把 progress/100 继续发
// onBackProgressedCompat，容器变换跟手式摩擦滑行到满程，动画结束才 onBackInvokedCompat（真关窗）。
//
// md3 接线裁决（在录）：
//   ① progressInterpolator = LINEAR —— BACK_GESTURE 插值已由 v9.21 裁决在 backSpec easing
//      层承载，回调层再插值会双重插值破坏「pill 与容器变换严格同相位」（fling-back-callback.js
//      头部接线裁决同录）；fling 域数值（×100 缩放桥）不受影响。
//   ② velocityTracker = ProgressVelocityTracker 适配（v9.22 已移植，back-pill.js 导出）——
//      喂点 x = progress×100（kt L104 逐字），calculateVelocity() 输出 (progress×100)/s 与
//      FlingAnimation 同域；addPosition(_, eventTime) 的 downTime 形参被滑窗实现忽略（#191
//      已录 Web 同构裁决），适配层显式标注。
//   ③ compat 回调双期分工：拖拽期 no-op（渲染由既有管线直写弹簧，防双写）；fling 滑行期
//      （backInvokedFlingAnim!=null 起至 reset）每帧 backSpec 求值 + 弹簧直写 —— 与拖拽期
//      同一求值公式（v9.21 二期接线同构），视觉零跳变。
//   ④ 滑行期 progressY 定格松手时值（kt BackEvent 构造 L58-64 只更新 progress，
//      touchX/Y 沿用 —— progressY 无 fling 推进语义，诚实标注映射）。
//   ⑤ 结束回调衔接 closeApp(vx, vy)：收场动画速度契约（v7.46）不变，仍传松手物理速度。
//
// VelocityTracker 适配（android.view.VelocityTracker 接口面 → ProgressVelocityTracker）：
//   addMovement(_, eventTime, x, _) → addPosition(eventTime, x)（滑窗实现忽略 downTime，#191
//   已录裁决）；computeCurrentVelocity(units) 惰性（calculateVelocity 内隐含 1000 换算）；
//   getXVelocity() → calculateVelocity()；clear() → resetTracking()。
const flingVelocityTracker = {
  addMovement(_downTime, eventTime, x) {
    this._impl.addPosition(eventTime, x);
  },
  computeCurrentVelocity(_units) { /* 惰性：getXVelocity 时求值 */ },
  getXVelocity() { return this._impl.calculateVelocity(); },
  clear() { this._impl.resetTracking(); },
  _impl: new ProgressVelocityTracker(),
};

/**
 * FlingOnBackAnimationCallback 单例（根页面边缘返回专用）。
 * compat 回调双期分工见上③；flingSwooping 标志区分滑行期/拖拽期。
 * onBackInvokedCompat 由接线处注入（closeApp 衔接需松手速度闭包，见 onUp 根页面分支）。
 */
const flingBack = new FlingOnBackAnimationCallback({
  progressInterpolator: LINEAR, // 裁决①：防双插值
  velocityTracker: flingVelocityTracker,
  onBackStartedCompat() { /* 拖拽期开始：现有管线 onDown 已处理，无额外动作 */ },
  onBackProgressedCompat(backEvent) {
    if (!flingBack.backInvokedFlingAnim) return; // 拖拽期 no-op（裁决③防双写）
    // fling 滑行期：与拖拽期同一求值公式（v9.21 二期接线同构）——
    // spec 求值 → 状态栏外观联动 → spec 绝对 scale 反解 p → 弹簧直写 → 渲染
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    backSpec.getBackTransformation(
      { progress: backEvent.progress, swipeEdge: backEvent.swipeEdge },
      flingBackFlingProgressY,
      backTr,
    );
    backBackground.customizeStatusBarAppearance(
      (screenH / 2 + backTr.translateY) - (screenH * backTr.scale) / 2,
      backEvent.progress,
    );
    const iconW = state.iconW || 58;
    const iconScaleX = iconW / screenW;
    const p = clamp((backTr.scale - iconScaleX) / (1 - iconScaleX), 0, 1.06);
    const targetX = screenW / 2 + backTr.translateX;
    const targetY = screenH / 2 + backTr.translateY;
    state.posSpring.x.x = targetX - state.iconCX;
    state.posSpring.y.x = targetY - state.iconCY;
    state.scaleSpring.x = p;
    scheduleGestureRender(p, targetX, targetY, { syncRadial: true });
  },
  onBackInvokedCompat() {
    // fling 滑行结束（progress 到满/速度阈值）→ 真关窗（收场速度契约见上⑤）
    // 幂等保护：防重入路径（fling 中 onBackStarted 兑现）与 end 回调可能双入 —— closeApp 只兑一次
    if (flingBackClosed) return;
    flingBackClosed = true;
    flingBackFlingActive = false;
    closeApp(flingBackReleaseVx, flingBackReleaseVy, clamp(-Math.hypot(flingBackReleaseVx, flingBackReleaseVy) * SCALE_VEL_SCALE, -2.4, 0));
  },
  onBackCancelledCompat() {
    flingBackFlingActive = false;
  },
});
// fling 滑行期状态（裁决④：progressY 定格松手时值；⑤：closeApp 速度闭包）
let flingBackFlingActive = false;
let flingBackClosed = false;   // onBackInvokedCompat 幂等门（commit 起手重置）
let flingBackFlingProgressY = 0;
let flingBackReleaseVx = 0;
let flingBackReleaseVy = 0;

// ==================== v7.23 底部横滑快速切换（Quick Switch） ====================
//
// 底部手势区左右轻滑 → 直接切换至相邻（上一/下一）后台应用，无需经过多任务卡片。
// 与既有体系的关系：
//   · 纯桌面（无应用/无分屏）：横滑 = 唤起最近应用（qs 独立于 state.drag 接管）；
//   · 应用内：BOTTOM 拖拽的横向分支（起判后转入 qs，竖向语义让位）；
//   · 三键导航栏：fusion 模式检测到横向主导同样委托 qs（两套底部交互一个引擎）；
//   · 旧应用降级 Closing Actor 缩向屏幕侧缘（demote exitTo），新应用自对侧
//     放大入场（openApp customRect）—— 与放射场/genie 同族连续动画语言。

const QUICK_SWITCH = {
  ENGAGE_PX: 32,     // 横向起判位移（px）
  DOMINANCE: 1.45,    // 横向主导比（|dx| > |dy| × 此值才起判）
  COMMIT_PX: 62,      // 提交位移阈值
  COMMIT_VEL: 520,    // 提交速度阈值（px/s）
  DRAG_GAIN: 0.42,    // 跟手增益（阻尼）
  FAR_CROSS: 160,     // 全增益段宽度
  FAR_GAIN: 0.16,     // 超出全增益段后的追加增益（深水区阻尼）
};

const qs = {
  active: false,
  moved: false,      // 是否已收到跟手 move（未移动的布防 400ms 自动撤除，防会话泄漏）
  armTimer: 0,
  fromDesktop: false,
  fromBottomDrag: false,
  dir: 1,          // 1 = 右滑（上一应用，新应用自左侧入场）；-1 = 左滑
  startX: 0, startY: 0, lastX: 0, lastT: 0, vx: 0, lastTx: 0,
  hintEl: null,
  // 2026-12-13：邻应用内容快照缓存（方向翻转才重解析；退役标签卡的图标/文案）
  neighborAppId: '',
  // v7.31 流畅度：DOM 写入按帧合并（与 scheduleGestureRender 同纪律）。
  // 高频 pointermove 只更新状态与待落帧 pend；transform/浮层透明度每帧至多写一次。
  rafId: 0, pend: null, lastOpacity: -1,
  // v7.31：提示浮层目标解析缓存 —— 列表在手势期不变，仅方向翻转时重解析
  hintDir: 0,
  // 接管瞬间抓取偏移（grab offset）：从 BOTTOM 竖向拖拽转入时窗口已被拖缩/横移，
  // qs 曲线值与真实视位的差量在此捕获，随横移进度衰减归零 —— 零跳变接管
  grabInit: false, grabOffsetX: 0, grabOffsetScale: 0,
  // v7.47：提示浮层防残留看门狗 —— 指针丢失（iframe 吞掉 pointerup、浏览器接管
  // 手势、事件链断裂）时 end/cancel 路径永远不走，浮层永久钉在屏幕上
  //（issue #6 img5：桌面左上角「最近应用 设置」残留）。无手势存活即强制回收。
  hintWatchdog: 0, hintWatchdogArms: 0,
};

// prefers-reduced-motion：快速切换仅保留平移（去 3D 偏转/缩放装饰）
let qsReducedMotion = false;
try {
  if (typeof matchMedia === 'function') {
    const _qrm = matchMedia(REDUCE_MOTION_QUERY);
    qsReducedMotion = isReduceMotionActive();
    _qrm.addEventListener?.('change', (e) => { qsReducedMotion = isReduceMotionActive(); });
  }
  // v10.56 #105：双通道判定缓存 + 属性通道订阅（html[data-a11y-reduce-motion] 用户开关）
  watchReduceMotion(document, (v) => { qsReducedMotion = v; });
} catch (e) { /* 无障碍查询不可用：按常规动效处理 */ }

/** v7.36：窗口「视觉在场」判定 —— cardZoom 挂起通道落定后窗口摘类隐去
 *  （state.isOpen 保持 true 的挂起语义，见 app-window runOverlayFly 落定回调），
 *  但用户看到的是桌面；横滑手势在此态必须按桌面语义处理（唤起 list[0]），
 *  否则被误判为「应用内横滑」切到 list[at±1]（实测：关闭 msg 后桌面横滑
 *  唤起 camera 而非 msg）。以 DOM .open 类为视觉真源，覆盖挂起落定前后
 *  一切竞态窗口：飞行在途 .open 仍在 → 应用内；落定摘类 → 桌面。 */
function isWindowVisiblyOpen() {
  return !!(dom.appWindow && dom.appWindow.classList.contains('open'));
}

/** 快速切换全局资格（锁屏/下拉面板/多任务/分屏/退场中均不可用；
 *  开/关动画在途不可用 —— 但底部拖拽自身驱动的窗口缩放不算失稳：
 *  横滑起判前竖向路径已把窗口拖缩（dragDist 含横向分量），这是拖拽的合法中间态） */
function quickSwitchEligible() {
  if (document.body.classList.contains('is-locked')) return false;
  if (isPullPanelsActive()) return false;
  const recentsEl = document.getElementById('recentAppsOverlay');
  if (recentsEl && recentsEl.classList.contains('active')) return false;
  if (typeof window !== 'undefined' && window.__splitInfo && window.__splitInfo().active) return false;
  if (state.isClosing) return false;
  // 正在进行中的 BOTTOM 拖拽是合法宿主（应用内横滑从它转入）；其它拖拽不可打断
  const hostedByBottomDrag = state.drag.active && state.gestureType === 'BOTTOM';
  if (state.isDragging && !hostedByBottomDrag) return false;
  // 开/关弹簧动画在途：窗口位姿未稳定，横移反馈会与 render 循环打架；
  // BOTTOM 拖拽自身驱动的缩放不算失稳（接管时用 grab 偏移无缝衔接）
  // v7.36：挂起隐去态（窗口不可见、isOpen=true 残留、scale≈卡片比例）
  // 不算失稳 —— 等同桌面，横滑应可用
  if (state.isOpen && isWindowVisiblyOpen() && !hostedByBottomDrag && Math.abs(state.scaleSpring.x - 1) > 0.02) return false;
  return true;
}

/** 解析横滑方向对应的切换目标（上一/下一/最近应用） */
function resolveQuickSwitchTarget(dir) {
  const list = getRecentAppsList();
  if (!list.length) return null;
  // v7.36：挂起隐去态（isOpen=true 残留但窗口已摘类）按桌面语义 —— 唤起 list[0]
  if (!state.isOpen || !state.currentApp || !isWindowVisiblyOpen()) {
    // 纯桌面：唤起最近应用
    const appId = list[0];
    const idx = initialApps.findIndex((a) => a.id === appId);
    return idx === -1 ? null : { appId, idx, entryFromLeft: dir > 0 };
  }
  const curIdx = list.indexOf(state.currentApp.id);
  const at = curIdx === -1 ? 0 : curIdx;
  const targetId = dir > 0 ? list[at + 1] : list[at - 1];
  if (!targetId) return null; // 已到列表边缘
  const idx = initialApps.findIndex((a) => a.id === targetId);
  if (idx === -1) return null;
  return { appId: targetId, idx, entryFromLeft: dir > 0 };
}

/**
 * 懒建并复用横滑「邻应用内容」浮层。
 * 2026-12-13 去标签：真机 Quickstep 快速切换（RecentsAnimationController）过程中
 * 只有下一任务的 task surface 从侧缘跟着手滑入，没有任何文字标签/图标胶囊。
 * 本层承载 getAppPreviewContentHTML 的任务快照（live iframe DOM srcdoc / 原生实例
 * 剥脚本克隆 / 冷任务占位三级来源），逐帧只露出一小部分——AOSP 真值语义的 Web
 * 等价物（Web 无 surface 截图接口，用现成 TaskSnapshot 预览核，不新开第二实例）。
 */
function ensureQuickSwitchHint() {
  if (qs.hintEl && qs.hintEl.isConnected) return qs.hintEl;
  const el = document.createElement('div');
  el.id = 'quickSwitchHint';
  el.className = 'quick-switch-hint';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="qsh-card qsh-neighbor"></div>';
  document.body.appendChild(el);
  qs.hintEl = el;
  qs.neighborAppId = '';
  return el;
}

/** v7.47：提示浮层防残留看门狗
 *  手势正常结束（end/cancel）都会 hideQuickSwitchHint；但指针丢失路径（iframe 内
 *  起手后浏览器接管、事件链断裂）会让 end/cancel 永远不达 —— 浮层永久残留。
 *  纪律：浮层只在 qs.active 手势期有权存活；看门狗到期时若无活跃手势 → 强制回收；
 *  手势仍在（长拖拽）则续期；续期超过 4 轮（约 9s，现实中不存在这种手势）
 *  连会话一起强制取消，双重兑底。 */
function armHintWatchdog() {
  if (qs.hintWatchdog) clearTimeout(qs.hintWatchdog);
  qs.hintWatchdog = setTimeout(() => {
    qs.hintWatchdog = 0;
    const el = qs.hintEl;
    if (!el || !el.isConnected) return; // 已正常回收
    if (qs.active && qs.hintWatchdogArms < 4) {
      qs.hintWatchdogArms += 1;
      armHintWatchdog(); // 手势仍在进行：续期观望
      return;
    }
    // 手势已死但浮层残留：完整走取消路径（复位 qs.active + 归位窗口 + 淡出浮层）
    cancelQuickSwitch();
  }, 2200);
}

/** 更新邻应用内容快照（目标变化/方向翻转时；强度与位移在 rAF 落帧时写入）
 *  v7.31：目标解析仅在同一手势首次与方向翻转时执行（recent 列表手势期不变），
 *  每帧省去 getRecentAppsList + 双 findIndex；快照 HTML 只在目标变化时重建。
 *  2026-12-13：退役文字标签、图标胶囊、边缘态占位——真机切换过程无标签。
 *  已到列表边缘 = 没有下一任务 surface，浮层保持空且 opacity 0（.edge 类）。 */
function updateQuickSwitchHint() {
  if (qs.dir === qs.hintDir && qs.hintEl && qs.hintEl.isConnected) return;
  qs.hintDir = qs.dir;
  const target = resolveQuickSwitchTarget(qs.dir);
  const el = ensureQuickSwitchHint();
  armHintWatchdog(); // v7.47：浮层在场即布防（每次更新重置，长拖拽安全续期）
  el.classList.remove('leaving');
  el.classList.toggle('from-left', qs.dir > 0);
  el.classList.toggle('edge', !target);
  const card = el.querySelector('.qsh-neighbor');
  const appId = target ? target.appId : '';
  if (card && appId !== qs.neighborAppId) {
    const app = target ? initialApps[target.idx] : null;
    card.innerHTML = app ? getAppPreviewContentHTML(app, window.innerWidth, window.innerHeight) : '';
    qs.neighborAppId = appId;
  }
}

/** 收尾浮层：淡出后移除（保持 DOM 干净，下次懒重建）
 *  v7.31：过渡只挂在 .leaving 类上 —— 基态无 transition，跟手期的逐帧透明度
 *  写入不再每帧重启过渡（此前浮层永远处于过渡中段 + backdrop-filter 反复失效，
 *  是横滑拖拽期抖动的主源之一） */
function hideQuickSwitchHint(immediate = false) {
  const el = qs.hintEl;
  qs.hintEl = null;
  qs.neighborAppId = '';
  qs.hintDir = 0;      // 下次手势重新解析目标
  qs.lastOpacity = -1; // 透明度写入去重缓存复位
  if (qs.hintWatchdog) { clearTimeout(qs.hintWatchdog); qs.hintWatchdog = 0; } // v7.47：撤销布防
  qs.hintWatchdogArms = 0;
  if (!el) return;
  // 提交切换 = RecentsAnimation 的 surface 连续交接：邻屏快照即帧摘除，
  // 与新应用入场（openApp customRect）零重影；回弹/取消仍走 240ms 淡出。
  if (immediate) { try { el.remove(); } catch (e) {} return; }
  el.classList.add('leaving');
  el.style.opacity = '0';
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 240);
}

/** v7.31：待落帧视觉写入（每帧至多一次，永远取最新值） */
function applyQuickSwitchVisual() {
  if (!qs.pend) return;
  const v = qs.pend;
  qs.pend = null;
  if (!qs.fromDesktop && dom.appWindow) {
    const tf = qsReducedMotion
      ? `translate3d(${v.tx.toFixed(1)}px, 0px, 0px)`
      : `translate3d(${v.tx.toFixed(1)}px, 0px, 0px) rotateY(${(-qs.dir * 2.4 * v.prog).toFixed(2)}deg) scale(${v.scale.toFixed(3)})`;
    dom.appWindow.style.transform = tf;
  }
  if (qs.hintEl) {
    const op = Math.round(v.opacity * 100) / 100;
    if (op !== qs.lastOpacity) {
      qs.hintEl.style.opacity = op.toFixed(2);
      qs.lastOpacity = op;
    }
    // AOSP RecentsAnimation：下一任务的 surface 与手势位移同量滑入（此处以
    // 现成 TaskSnapshot 预览核承载），窗口从对应侧缘露出一小部分；非卡片标签。
    const card = qs.hintEl.querySelector('.qsh-neighbor');
    if (card && qs.neighborAppId) {
      const W = window.innerWidth;
      const reveal = clamp(Math.abs(v.tx), 0, W);
      const x = qs.dir > 0 ? reveal - W : W - reveal;
      card.style.transform = `translate3d(${x.toFixed(1)}px, 0px, 0px)`;
    }
  }
}

/** v7.31：立即落帧（提交/回弹前调用，从真实视位接力零偏差） */
function flushQuickSwitchVisual() {
  if (qs.rafId) { cancelAnimationFrame(qs.rafId); qs.rafId = 0; }
  if (qs.pend) applyQuickSwitchVisual();
}

/**
 * 快速切换开始（独立接管 or 从 BOTTOM 拖拽转入）。
 * @returns {boolean} 是否成功接管（未接管时调用方继续原手势流程）
 */
export function beginQuickSwitch(x, y) {
  if (qs.active) return true; // 已接管中（window 级与导航栏 fusion 双入口并发）：幂等
  if (!quickSwitchEligible()) return false;
  qs.active = true;
  qs.fromDesktop = !state.isOpen || !isWindowVisiblyOpen(); // v7.36：挂起隐去态 = 桌面语义
  qs.fromBottomDrag = state.gestureType === 'BOTTOM_SWITCH' || state.drag.active;
  qs.dir = 1;
  qs.startX = x; qs.startY = y;
  qs.lastX = x; qs.lastT = performance.now();
  qs.vx = 0; qs.lastTx = 0;
  qs.moved = false;
  qs.grabInit = false; qs.grabOffsetX = 0; qs.grabOffsetScale = 0;
  qs.rafId = 0; qs.pend = null; qs.lastOpacity = -1; qs.hintDir = 0; // v7.31 帧合并状态复位
  clearPendingSwitchRebound(); // 回弹残留清零（此刻窗口应回到稳定态被接管）
  if (dom.gestureBarContainer) dom.gestureBarContainer.classList.add('switching');
  if (navigator.vibrate) navigator.vibrate(6);
  // 布防超时：begin 后始终未收到跟手 move（合成事件只投 pointerdown、
  // move/up 被 mouseDown/isDragging 门卫丢弃的一类泄漏路径）→ 400ms 自动撤防，
  // 杜绝陈旧 qs 会话吞掉后续底部手势
  clearTimeout(qs.armTimer);
  qs.armTimer = setTimeout(() => {
    if (qs.active && !qs.moved) cancelQuickSwitch();
  }, 400);
  return true;
}

/** 竖向主导出现时快速切换自行撤场：交还原手势语义
 *  （导航栏 fusion 的竖向上滑 / 应用内 BOTTOM 拖拽各自继续） */
function cancelQuickSwitch() {
  if (!qs.active) return;
  qs.active = false;
  clearTimeout(qs.armTimer);
  flushQuickSwitchVisual(); // v7.31：先落帧再交还原手势（竖向拖拽从真实视位续接）
  if (dom.gestureBarContainer) dom.gestureBarContainer.classList.remove('switching');
  hideQuickSwitchHint();
  if (dom.appWindow && !qs.fromDesktop && qs.lastTx !== 0) {
    dom.appWindow.style.transition = 'transform 0.3s cubic-bezier(0.22, 1.05, 0.28, 1)';
    dom.appWindow.style.transform = 'translate3d(0px, 0px, 0px)';
    setTimeout(() => {
      if (dom.appWindow && dom.appWindow.style.transition) {
        dom.appWindow.style.transition = '';
        if (!qs.active) dom.appWindow.style.transform = '';
      }
    }, 340);
  }
  // 从 BOTTOM 拖拽转入的：交还给竖向拖拽语义（drag 状态全程未动，无缝续接）
  if (state.gestureType === 'BOTTOM_SWITCH') state.gestureType = 'BOTTOM';
}

/** 快速切换跟手更新（窗口横移 + 3D 微偏转 + 提示浮层）
 *  接管瞬间：从竖向拖拽的当前视位无缝衔接（grab 偏移随横移衰减归零） */
export function moveQuickSwitch(x, y) {
  if (!qs.active) return;
  if (!qs.moved) {
    qs.moved = true;
    clearTimeout(qs.armTimer);
  }
  const dx = x - qs.startX;
  const dy = y - qs.startY;
  // 竖向主导出现（起判后又折返向上）：不是快速切换 —— 自行撤场交还原手势语义
  if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx) * 1.2) {
    cancelQuickSwitch();
    return;
  }
  const now = performance.now();
  const dtMs = Math.max(1, now - qs.lastT);
  // v7.31：速度 EMA 时间归一（τ=50ms，α=1-e^(-dt/τ)）—— 60/120Hz 事件率下
  // 平滑一致，甩动提交阈值（COMMIT_VEL）不再随设备采样率漂移
  const alpha = 1 - Math.exp(-dtMs / 50);
  qs.vx += alpha * (((x - qs.lastX) / dtMs) * 1000 - qs.vx);
  qs.lastX = x; qs.lastT = now;
  qs.dir = dx >= 0 ? 1 : -1;
  const ax = Math.abs(dx);
  const near = Math.min(ax, QUICK_SWITCH.FAR_CROSS) * QUICK_SWITCH.DRAG_GAIN;
  const far = Math.max(0, ax - QUICK_SWITCH.FAR_CROSS) * QUICK_SWITCH.FAR_GAIN;
  let tx = Math.sign(dx) * (near + far);
  const prog = clamp(Math.abs(tx) / 110, 0, 1);
  let scale = qsReducedMotion ? 1 : 1 - 0.012 * prog;

  if (!qs.fromDesktop) {
    if (!qs.grabInit) {
      // 首帧捕获差量：qs 曲线在当前 dx 的值 vs 竖向拖拽留下的真实视位
      // （窗口视觉横移 = 窗口中心 − 屏幕中心 = iconCX + posSpring.px − W/2）
      qs.grabInit = true;
      const visualTx = (state.iconCX + state.posSpring.px) - window.innerWidth / 2;
      qs.grabOffsetX = visualTx - tx;
      qs.grabOffsetScale = state.scaleSpring.x - scale;
    }
    const decay = clamp(1 - Math.max(0, ax - QUICK_SWITCH.ENGAGE_PX) / 150, 0, 1);
    tx += qs.grabOffsetX * decay;
    scale = Math.max(0.05, scale + qs.grabOffsetScale * decay);
    qs.lastTx = tx;
  }
  // 目标/方向先解析（缓存命中零成本），再组装待落帧 —— 首个跟手帧即有邻应用内容
  updateQuickSwitchHint();
  // v7.31 流畅度：DOM 写入按帧合并 —— 状态即时更新，transform 与浮层透明度
  // 每帧至多写一次（永远取最新值；与 scheduleGestureRender 同一纪律）
  // 真机 Quickstep 的 task surface 是纯跟手滑入、无透明度渐显；仅边缘态
  //（无下一任务 surface 可露）恒透明。hintProg 保留供调用方语义清晰，不参与合成。
  qs.pend = { tx, scale, prog, opacity: qs.neighborAppId ? 1 : 0 };
  if (!qs.rafId) {
    qs.rafId = requestAnimationFrame(() => {
      qs.rafId = 0;
      applyQuickSwitchVisual();
    });
  }
}

/**
 * 快速切换结束：提交切换（旧应用横向缩出 + 新应用对侧放大入场）或回弹。
 */
export function endQuickSwitch() {
  if (!qs.active) return;
  qs.active = false;
  clearTimeout(qs.armTimer);
  flushQuickSwitchVisual(); // v7.31：先落最后一帧，提交/回弹从真实视位接力零偏差
  if (dom.gestureBarContainer) dom.gestureBarContainer.classList.remove('switching');

  const dx = qs.lastX - qs.startX;
  const dir = dx >= 0 ? 1 : -1;
  const committed = Math.abs(dx) > QUICK_SWITCH.COMMIT_PX || Math.abs(qs.vx) > QUICK_SWITCH.COMMIT_VEL;
  const target = resolveQuickSwitchTarget(dir);
  hideQuickSwitchHint(!!(committed && target)); // 提交 = surface 即时交接；回弹 = 淡出

  // 点击穿透抑制：横滑释放不应被当作对桌面图标/应用内容的轻点
  state.lastGestureMoved = true;
  state.lastGestureEndedAt = performance.now();

  if (committed && target) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const rw = Math.round(W * 0.52);
    const rh = Math.round(H * 0.52);
    const top = Math.round((H - rh) / 2);
    // 新应用入场源：对侧半屏矩形（中心留在视口裕量内，过 isValidSourceRect）
    const entryRect = target.entryFromLeft
      ? { left: -Math.round(W * 0.30), top, width: rw, height: rh }
      : { left: Math.round(W * 0.78), top, width: rw, height: rh };
    // 旧应用退场终点：滑出方向的屏外矩形（isFiniteRect 允许视口外）
    const exitRect = target.entryFromLeft
      ? { left: Math.round(W * 1.10), top, width: rw, height: rh }
      : { left: -Math.round(W * 0.62), top, width: rw, height: rh };
    if (navigator.vibrate) navigator.vibrate(12);
    openApp(target.idx, null, entryRect, {
      prevExitRect: exitRect,
      prevOffsetX: qs.fromDesktop ? 0 : qs.lastTx,
    });
    return;
  }

  // 回弹（未达阈值 / 已到边缘）：CSS 过渡归位，动画语言与弹簧回弹同族
  if (committed && !target && navigator.vibrate) navigator.vibrate([8, 34]);
  if (dom.appWindow && !qs.fromDesktop && qs.lastTx !== 0) {
    dom.appWindow.style.transition = 'transform 0.36s cubic-bezier(0.22, 1.05, 0.28, 1)';
    dom.appWindow.style.transform = 'translate3d(0px, 0px, 0px)';
    setTimeout(() => {
      if (dom.appWindow && dom.appWindow.style.transition) {
        dom.appWindow.style.transition = '';
        dom.appWindow.style.transform = '';
      }
    }, 400);
  } else if (dom.appWindow && !qs.fromDesktop) {
    dom.appWindow.style.transition = '';
    dom.appWindow.style.transform = '';
  }
}

// ==================== 手势记录 ====================

function recordHistory(x, y, t) {
  state.drag.history.push({ x, y, t });
  if (state.drag.history.length > 6) state.drag.history.shift();
}

function getReleaseVelocity() {
  const h = state.drag.history;
  if (h.length < 2) return { vx: 0, vy: 0 };

  let vx = 0, vy = 0, w = 0;
  for (let i = h.length - 1; i > 0; i--) {
    const dt = (h[i].t - h[i - 1].t) / 1000;
    if (dt <= 0) continue;
    vx += (h[i].x - h[i - 1].x) / dt;
    vy += (h[i].y - h[i - 1].y) / dt;
    w++;
  }
  if (!w) return { vx: 0, vy: 0 };
  return { vx: vx / w, vy: vy / w };
}

// ==================== 共享判定（分屏通道与主通道同阈值） ====================

/** 向上轻划/停顿 → 唤出多任务预触发（只触发一次；含触觉反馈） */
function maybeTriggerRecentsPause(upwardDy, maxDy) {
  if (isRecentPauseTriggered) return;
  const elapsed = performance.now() - dragStartTime;
  if (upwardDy <= 40 || upwardDy >= maxDy) return;
  const { vx, vy } = getReleaseVelocity();
  const curSpeed = Math.hypot(vx, vy);
  // 向上轻划并减速/停顿，或者平缓上滑超过阈值，灵敏唤起后台多任务
  if ((elapsed > 110 && curSpeed < 450) || elapsed > 200 || (upwardDy > 50 && vy > -180)) {
    isRecentPauseTriggered = true;
    if (navigator.vibrate) navigator.vibrate([15, 35]);
  }
}

/** 统一 dismissal 判定：距离达标 / 速度达标 / 向上甩动 / 明显上滑位移 */
function shouldDismissGesture(dragDist, speed, vy, upwardDy) {
  const distThresh = window.innerHeight * DISMISS_DIST_RATIO;
  return dragDist > distThresh ||
    speed > DISMISS_VEL ||
    vy < -FLICK_VEL ||
    (upwardDy > 35 && vy < -120) ||
    upwardDy > 90;
}

// ==================== 手势开始 ====================

export function onDown(x, y, forcedType = null, targetEl = null) {
  // v7.49：落在可拖拽交互控件上的按下不进入手势系统 —— 开关/滑杆拖拽跟随与
  // 边缘手势抢同一 pointer 流（如屏幕边缘附近的开关拖到最左被 EDGE_LEFT 抢断）
  if (!forcedType && targetEl && targetEl.closest && targetEl.closest(INTERACTIVE_DRAG_SELECTOR)) return;
  if (!forcedType && targetEl && targetEl.closest &&
      inEnlargedGestureZone(x, y) && targetEl.closest(INTERACTIVE_CONTROL_SELECTOR)) return;
  // 锁屏状态下屏蔽一切窗口手势（锁屏层有自己的上滑解锁手势）
  if (document.body.classList.contains('is-locked')) return;
  // #98 屏幕固定：pinned 态融合手势引擎整体冻结（裁决 aosp/screen-pinning.js 头注①：
  // 避免应用跟手缩小/快速切换等复杂手势与单应用固定语义冲突；退出收敛为长按返回键单通道）
  if (pinCtl.isPinned()) return;
  // 下拉状态栏/通知栏激活或正在交互时，防止干扰底层桌面
  if (isPullPanelsActive()) return;

  // v7.23：新手势入口先清快速切换回弹残留（残留 transition 会让后续逐帧
  // render 的 transform 写入被过渡滞后一帧，跟手感断裂）
  if (!qs.active) clearPendingSwitchRebound();

  // v7.23：纯桌面（无应用/无分屏/无壁纸菜单）的底部横滑 → 快速切换（唤起最近应用）。
  // 此路径下 state.drag 不激活（原 onDown 在此早退），qs 独立接管后续 move/up。
  // 底部来源两种：手势条容器强制 BOTTOM（应用内该容器才可见）；桌面态手势条随
  // appWindow 隐藏，只剩 window 级 mousedown/touchstart 的底部 75px 命中（forcedType=null）。
  const qsBottomZone = forcedType === 'BOTTOM' ||
    (!forcedType && y > window.innerHeight - 75);
  if (qsBottomZone && (!state.isOpen || !isWindowVisiblyOpen()) && !state.isClosing && !state.isDragging) {
    const tpOverlayEl = document.getElementById('themePickerOverlay');
    const tpMenuOpen = !!(tpOverlayEl && tpOverlayEl.classList.contains('active'));
    const splitActive = !!(typeof window !== 'undefined' && window.__splitInfo && window.__splitInfo().active);
    if (!tpMenuOpen && !splitActive && beginQuickSwitch(x, y)) return;
  }

  // v7.6：壁纸菜单打开时，边缘手势语义改为「关闭壁纸菜单」（拖拽跟手跳过，提交即回收）
  overlayBackDrag = false;
  ovBack = null;

  const winW = window.innerWidth;
  const winH = window.innerHeight;

  // ---------- 分屏态底部上滑：跟手抬起分屏浮层，松手退出分屏 / 唤出多任务 ----------
  if (!state.isOpen || state.isClosing || state.isDragging) {
    // v7.7-B：壁纸菜单打开时（桌面上下文、无前台应用）边缘手势必须继续可用——
    // 语义为「交互式预览返回关闭菜单」。此前此分支直接 return，边缘手势在
    // 桌面态完全失效（v7.6 的菜单拦截因此成为死代码，用户怎么滑都关不掉）。
    const tpOverlayEl = document.getElementById('themePickerOverlay');
    const tpMenuOpen = !!(tpOverlayEl && tpOverlayEl.classList.contains('active'));
    if (!(tpMenuOpen && !state.isDragging && !state.isClosing)) {
      const splitBridge = (typeof window !== 'undefined') ? window.__splitGestures : null;
      if (state.isDragging || state.isClosing || !splitBridge || !splitBridge.active()) return;
      if (forcedType !== 'BOTTOM' && y <= winH - 75) return;
      if (splitDragMode) return;
      splitDragMode = true;
      state.gestureType = 'BOTTOM';
      dragStartTime = performance.now();
      isRecentPauseTriggered = false;
      state.drag = {
        active: true,
        startX: x,
        startY: y,
        offsetX: 0,
        offsetY: 0,
        history: [{ x, y, t: performance.now() }],
      };
      state.isDragging = true;
      if (navigator.vibrate) navigator.vibrate(8);
      return;
    }
  }

  if (forcedType) {
    state.gestureType = forcedType;
  } else if (y > winH - 75) {
    state.gestureType = 'BOTTOM';
  } else if (x < EDGE_TRIGGER_WIDTH) {
    state.gestureType = 'EDGE_LEFT';
  } else if (x > winW - EDGE_TRIGGER_WIDTH) {
    state.gestureType = 'EDGE_RIGHT';
  } else if (y > winH - BOTTOM_TRIGGER) {
    state.gestureType = 'BOTTOM';
  } else {
    return;
  }

  // v7.8：边缘手势遭遇 page-like 全屏页 —— 查注册表接管（整页跟手滑出，透出桌面）
  // v7.49：beginGesture 与视觉反馈延迟到 onMove 方向确认（edgePending 模式）——
  // 按下即激活会在「边缘附近的滚动/斜滑」上闪出预览帧，与滚动 pointercancel
  // 竞争时呈现预览态闪现/横跳。此处仅登记 pending。
  if (state.gestureType === 'EDGE_LEFT' || state.gestureType === 'EDGE_RIGHT') {
    edgeConfirmed = false;
  }

  const curCX = state.iconCX + state.posSpring.px;
  const curCY = state.iconCY + state.posSpring.py;

  dragStartTime = performance.now();
  isRecentPauseTriggered = false;

  state.drag = {
    active: true,
    startX: x,
    startY: y,
    offsetX: curCX - x,
    offsetY: curCY - y,
    history: [{ x, y, t: performance.now() }],
    // 子页面边缘拖拽的起始进度（若正在返回动画中接管，从当前弹簧位置继续跟手）
    startSubP: state.navHistory.length > 1 ? clamp(state.subpageSpring.x, 0, 1) : 1,
  };
  state.isDragging = true;

  // 禁用 iframe 捕获，使拖拽在沙箱应用上保持 120 FPS 丝滑追踪
  if (dom.appWindow) dom.appWindow.classList.add('dragging');

  // 显示视觉反馈
  // v7.49：边缘手势的指示条高亮延迟到方向确认（activateEdgeBackChannel）
  if (state.gestureType === 'BOTTOM') dom.triggerZone.classList.add('active');

  // 停止当前动画 — 但并行 Closing Actor / 放射场仍在飞行时保持循环运行，避免在飞动画被冻结
  if (state.rafId && !isParallelAnimationActive()) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

// ==================== 手势移动 ====================

/** v7.49：边缘手势方向确认后的激活副作用（原 onDown 即时副作用，延迟至此） */
function activateEdgeBackChannel() {
  const backDir = state.gestureType === 'EDGE_LEFT' ? 1 : -1;
  state.subpageBackDir = backDir;
  state.subpageBackTy = 0;
  ovBack = findActiveOverlayBack();
  overlayBackDrag = !!ovBack;
  if (overlayBackDrag) {
    ovBack.beginGesture(backDir);
  } else if (state.navHistory.length <= 1) {
    // v7.28 预览式返回：宿主子页让位后，页内返回目标接管（模块消费器 > iframe PB；
    // canBack=true 才接管，根层语义（缩窗关闭）不受影响）
    const mb = getActiveModuleBack();
    if (mb && typeof mb.beginGesture === 'function') {
      pbDrag = { kind: 'module', def: mb };
      mb.beginGesture(backDir);
    } else {
      const pb = getActivePBTarget();
      if (pb && pb.canBack) {
        pbDrag = { kind: 'iframe', win: pb.win };
        pbSend(pb.win, { type: 'PB_GESTURE', phase: 'begin', dir: backDir });
      }
    }
  }
  if (state.gestureType === 'EDGE_LEFT') dom.edgeLeft.classList.add('active');
  else dom.edgeRight.classList.add('active');
  // v8.21 #42：A17 pill 出现（BackPanel 同步：ENTRY 态起点 = 方向确认；
  // pill 激活期压制 edge-indicator——#42「弃自创样式」，A17 手势期唯一视觉 = pill）
  backPill.begin(state.gestureType, state.drag.startY);
  // v9.22 #191 差异 3：背景层机制武装（BackAnimationBackground.ensureBackground 同源
  // startAnimation 时序；DOM 层可见性延迟到 commit —— 议题口径，见 back-animation.js 头部偏差②）。
  // 仅根页面边缘返回武装（容器变换通道）：子页/预览/PB 路径各属既有契约，不在 #191 范围。
  if (!overlayBackDrag && !pbDrag && state.navHistory.length <= 1) {
    backBackground.ensureBackground(
      { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight },
      backBackgroundColor(),
      28, // statusbarHeight（md3 状态栏定高，css/status-bar.css）
      { showLayer: false },
    );
  }
}

export function onMove(x, y) {
  // v10.56 #253：三段手势侧边栏接管期整体让位（停顿消歧确认后液滴/小球跟手由 sidebubble 持有，
  // 本引擎不再启动边缘返回预览/页面翻动——与 isPullPanelsActive 打断早退同构）
  if (isSideBubbleActive()) return;
  // v7.23：快速切换跟手路由（qs 独立接管时 state.drag 未激活，需在此先行）
  if (qs.active) { moveQuickSwitch(x, y); return; }
  if (isPullPanelsActive()) {
    if (state.drag.active) {
      state.drag.active = false;
      state.isDragging = false;
      dom.triggerZone.classList.remove('active');
      dom.edgeLeft.classList.remove('active');
      dom.edgeRight.classList.remove('active');
      // v7.28：拖拽被打断 —— 页内返回手势同步取消，避免子应用滞留在手势态
      if (pbDrag) {
        if (pbDrag.kind === 'iframe') pbSend(pbDrag.win, { type: 'PB_GESTURE', phase: 'end', commit: false, vx: 0 });
        else if (typeof pbDrag.def.endGesture === 'function') pbDrag.def.endGesture(false, 0);
        pbDrag = null;
      }
      backPill.interrupt(); // §7.39 ACTION_CANCEL 同构：拦截手势即 GONE（最小动静，不播放取消形变）
      backBackground.removeBackground(); // v9.22 #191：打断同步拆层复位（removeBackground 幂等）
    }
    return;
  }
  if (!state.drag.active) return;
  recordHistory(x, y, performance.now());

  // v7.49：边缘手势方向确认门控 —— 横向主导确认后才激活预览；垂直主导放
  // 弃手势让位滚动。pending 期间不渲染、不 beginGesture、无指示条。
  if ((state.gestureType === 'EDGE_LEFT' || state.gestureType === 'EDGE_RIGHT') && !edgeConfirmed) {
    const dx0 = x - state.drag.startX;
    const dy0 = y - state.drag.startY;
    const hDist = Math.abs(dx0);
    const vDist = Math.abs(dy0);
    if (hDist >= EDGE_CONFIRM_SLOP && hDist > vDist * 1.1) {
      edgeConfirmed = true;
      activateEdgeBackChannel();
    } else if (vDist >= EDGE_CONFIRM_SLOP && vDist >= hDist) {
      // 垂直主导：这是滚动/列表操作 —— 整个手势作废，触摸流交还原生滚动
      state.gestureType = 'NONE';
      state.drag.active = false;
      state.isDragging = false;
      if (dom.appWindow) dom.appWindow.classList.remove('dragging');
      return;
    } else {
      return; // 位移未过 slop，继续观察
    }
  }

  const screenW = window.innerWidth;
  const screenH = window.innerHeight;

  // ---------- 分屏态底部拖拽：浮层跟手抬起 + 停顿唤出多任务 ----------
  if (splitDragMode && state.gestureType === 'BOTTOM') {
    const upwardDy = state.drag.startY - y;
    maybeTriggerRecentsPause(upwardDy, window.innerHeight * 0.7);

    if (window.__splitGestures) window.__splitGestures.nudge(upwardDy);
    return;
  }

  // ---------- 底部拖拽 → 缩放关闭 / 停顿唤出多任务 ----------
  if (state.gestureType === 'BOTTOM') {
    // v7.23：横向起判 —— 底部左右轻滑转入快速切换（竖向关闭/多任务语义让位）。
    // 起判前先落定可能在途的竖向手势渲染帧，再写入横移 transform，杜绝首帧覆写闪烁
    if (!qs.active) {
      const dx0 = x - state.drag.startX;
      const dy0 = state.drag.startY - y;
      if (
        Math.abs(dx0) > QUICK_SWITCH.ENGAGE_PX &&
        Math.abs(dx0) > Math.abs(dy0) * QUICK_SWITCH.DOMINANCE &&
        !isRecentPauseTriggered &&
        quickSwitchEligible()
      ) {
        flushGestureRender(); // 清掉竖向阶段排程中的渲染帧（此刻视觉 ≈ 全屏，无跳变）
        dom.triggerZone.classList.remove('active');
        if (beginQuickSwitch(state.drag.startX, state.drag.startY)) {
          state.gestureType = 'BOTTOM_SWITCH';
          moveQuickSwitch(x, y);
          return;
        }
      }
    }

    const fingerCX = x + state.drag.offsetX;
    const fingerCY = y + state.drag.offsetY;

    const dragDist = Math.hypot(x - state.drag.startX, y - state.drag.startY);
    const upwardDy = state.drag.startY - y;
    const maxDrag = screenH * MAX_DRAG_RATIO;
    const rawP = 1 - dragDist / maxDrag;
    const p = clamp(rawP, -0.3, 1.2);

    // 监测上滑停顿 (Swipe Up and Pause -> Recents Multitasking)
    maybeTriggerRecentsPause(upwardDy, screenH * 0.7);
    if (isRecentPauseTriggered) dom.triggerZone.classList.add('holding-recents');

    // 直接设置弹簧位置（手动追踪）
    state.posSpring.x.x = fingerCX - state.iconCX;
    state.posSpring.x.v = 0;
    state.posSpring.x.target = fingerCX - state.iconCX;
    state.posSpring.y.x = fingerCY - state.iconCY;
    state.posSpring.y.v = 0;
    state.posSpring.y.target = fingerCY - state.iconCY;
    state.scaleSpring.x = p;
    state.scaleSpring.v = 0;
    state.scaleSpring.target = p;

    // 放射场与拖拽进度 1:1 同步跟手（释放后由弹簧接管）；DOM 写入按帧合并
    scheduleGestureRender(p, fingerCX, fingerCY, { syncRadial: true });
    return;
  }

  // ---------- 边缘拖拽 → 返回上级 / 关闭 ----------
  if (state.gestureType === 'EDGE_LEFT' || state.gestureType === 'EDGE_RIGHT') {
    // v8.21 #42：pill 跟手进度（四通道公共点——投影位移 + 纵向偏移，BackPanelController.handleMoveEvent 同构）
    const pillDx = state.gestureType === 'EDGE_LEFT'
      ? (x - state.drag.startX)
      : (state.drag.startX - x);
    backPill.progress(Math.max(0, pillDx), y - state.drag.startY);
    // v7.8：page-like 全屏页交互式返回 —— 传原始投影位移，1:1/橡皮筋映射由 def 内部处理
    if (overlayBackDrag && ovBack) {
      const rawDxTp = state.gestureType === 'EDGE_LEFT'
        ? (x - state.drag.startX)
        : (state.drag.startX - x);
      ovBack.progressGesture(rawDxTp);
      return;
    }
    // v7.28 页内预览返回跟手转发（原始投影位移，1:1 映射由接收方处理；
    // v7.41 补传纵向位移 dy —— 卡片上下跟随手指）
    if (pbDrag) {
      const rawDxPb = state.gestureType === 'EDGE_LEFT'
        ? (x - state.drag.startX)
        : (state.drag.startX - x);
      const rawDyPb = y - state.drag.startY;
      if (pbDrag.kind === 'iframe') pbSend(pbDrag.win, { type: 'PB_GESTURE', phase: 'progress', dx: rawDxPb, dy: rawDyPb });
      else if (typeof pbDrag.def.progressGesture === 'function') pbDrag.def.progressGesture(rawDxPb, rawDyPb);
      return;
    }
    const rawDx = state.gestureType === 'EDGE_LEFT'
      ? (x - state.drag.startX)
      : (state.drag.startX - x);
    const clampedDx = Math.max(0, rawDx);

    if (state.navHistory.length > 1) {
      // 子页面间滑动 — 进度写入弹簧（拖拽期循环跳过弹簧积分，松手后由同一弹簧无缝接管）
      // v7.75：恢复 v7.41 线性 1:1 跟手映射（v7.72 官方减速映射退役）——用户裁决：
      // 预览式返回必须保持「顶页缩放+横移跟手 + 下方前级压暗」的卡片视觉语言，
      // v7.72 居中缩放淡换（顶页 35% 进度全隐 + 底页从后方淡入）不符合预期。
      // 渲染走 renderSubPages 统一卡片通道（subpageMotion 不再置 'back'）。
      const subP = clamp(state.drag.startSubP - clamp(clampedDx / (screenW * 0.85), 0, 1), 0, 1);
      state.popInProgress = false; // 拖拽接管进行中的返回
      state.subpageSpring.x = subP;
      state.subpageSpring.v = 0;
      state.subpageSpring.target = subP;
      // v7.41 垂直跟随：手指纵向位移 → 页面纵向位移（渲染时 × backProgress，
      // 随返回进度出现；松手后随同一弹簧返回/弹出自动收敛，无需独立衰减器）
      state.subpageBackTy = clamp(
        (y - state.drag.startY) * SUBPAGE_TY_GAIN,
        -SUBPAGE_TY_MAX, SUBPAGE_TY_MAX,
      );
      scheduleGestureRender(0, 0, 0, { forceSub: true, main: false });
    } else {
      // #146 四期：fling 滑行期手势让位（防弹簧双写竞争；滑行即持 closeApp 兑现在即）
      if (flingBackFlingActive) return;
      // #146 二期：根页面边缘返回 → AOSP 容器变换（ST1 dismissAppForSysUi）驱动。
      // 自创曲线退役（旧：p = 1−pullRatio·0.35 钳位 [0.65,1] + 横移 0.3 系数 + 纵移 0.15 系数
      // —— 三系数均无源码锚，#146 现状盘点点名「关窗时自创的曲线」）。
      // 进度同相位：pill fullScreenProgress 同源公式（412dp 阈值 / STATIC_THRESHOLD 16dp，
      // BackPanelController handleMoveEvent 同构）—— #146 交底「pill 与容器变换严格同相位」。
      const xT = Math.max(0, rawDx);
      const backThr = Math.min(screenW, 412); // navigation_edge_action_progress_threshold 412dp
      const progress = clamp((xT - 16) / Math.max(backThr - 16, 1), 0, 1); // STATIC_THRESHOLD 16dp
      // progressY 调用方权威公式（OnBackAnimationCallbackExtension.kt L54）：
      // progressY = (touchY − initialY)/screenH，带符号 —— LINEAR 恒等透传后双向跟手
      const progressY = (y - state.drag.startY) / screenH;
      // #146 四期：拖拽期喂 FlingOnBackAnimationCallback（kt onBackProgressed 同序）——
      // 内部 LINEAR 插值（裁决①恒等）→ velocityTracker 喂点 x=progress×100（kt L104）→
      // lastBackEvent 更新（fling 起始值域）→ compat 回调拖拽期 no-op（防双写）。
      flingBackFlingProgressY = progressY; // 裁决④：滑行期 progressY 定格松手时值
      // kt 时序（started → progressed）：md3 onDown 无 BackEvent 构造点，首次 move 补发
      // onBackStarted（downTime 初始化 —— kt L90；此后喂点才进 tracker，kt L98 判空同构）
      if (!flingBack.downTime) {
        flingBack.onBackStarted({
          touchX: x,
          touchY: y,
          progress,
          swipeEdge: state.gestureType,
          frameTimeMillis: performance.now(),
        });
      }
      flingBack.onBackProgressed({
        touchX: x,
        touchY: y,
        progress,
        swipeEdge: state.gestureType,
        frameTimeMillis: performance.now(),
      });
      backSpec.getBackTransformation(
        { progress, swipeEdge: state.gestureType },
        progressY,
        backTr,
      );

      // v9.22 #191 差异 3：状态栏外观联动 —— customizeStatusBarAppearance(top) 逐字调用位
      // （CrossActivityBackAnimation.kt L247 onGestureProgress 每帧调用同构）。
      // closing window top：窗口绕中心缩放（ST1 无 pivot = CENTER），
      // top = targetY − screenH·scale/2 —— 拖拽进度增长窗口缩小，top 随之越过状态栏半高。
      const closingTop = (screenH / 2 + backTr.translateY) - (screenH * backTr.scale) / 2;
      backBackground.customizeStatusBarAppearance(closingTop, progress);

      // spec 绝对 scale → render p 通道反解：sx = iconScaleX + (1−iconScaleX)·p（app-window.js L113）
      // X 轴锚定（margin 数学在 X 轴）；iconScaleY 轴残差 <1%（58 方形图标，视觉恒同，
      // AOSP uniform scale 经非等比 icon→window 管道的诚实折衷，已写入 #146 交付帖）。
      const iconW = state.iconW || 58;
      const iconScaleX = iconW / screenW;
      const p = clamp((backTr.scale - iconScaleX) / (1 - iconScaleX), 0, 1.06);

      const targetX = screenW / 2 + backTr.translateX;
      const targetY = screenH / 2 + backTr.translateY;

      state.posSpring.x.x = targetX - state.iconCX;
      state.posSpring.y.x = targetY - state.iconCY;
      state.scaleSpring.x = p;

      scheduleGestureRender(p, targetX, targetY, { syncRadial: true });
    }
  }
}

// ==================== 手势结束 ====================

export function onUp() {
  if (dom.appWindow) dom.appWindow.classList.remove('dragging');

  // v7.23：快速切换收尾（先于 drag 状态机 —— qs 可独立于 drag 存在，
  // 如纯桌面横滑唤起最近应用；提交/回弹逻辑全部在 endQuickSwitch 内）
  if (qs.active) endQuickSwitch();

  // v10.56 #253：侧边栏接管期收尾让位 —— onMove 全程早退但 onDown 可能已置 drag 态，
  // 此处复位防本引擎把零位移 pointer 流误判为一次边缘手势（与 onMove 让位同构）
  if (isSideBubbleActive()) {
    state.drag.active = false;
    state.isDragging = false;
    dom.triggerZone && dom.triggerZone.classList.remove('active');
    dom.edgeLeft && dom.edgeLeft.classList.remove('active');
    dom.edgeRight && dom.edgeRight.classList.remove('active');
    return;
  }

  if (!state.drag.active) return;
  state.drag.active = false;
  state.isDragging = false;

  dom.triggerZone.classList.remove('active');
  dom.edgeLeft.classList.remove('active');
  dom.edgeRight.classList.remove('active');

  // 手势期渲染按帧合并：先落最后一帧再交接物理，弹簧初值与画面零偏差
  // v7.23：BOTTOM_SWITCH 路径不交接弹簧（横移反馈由 qs 直管，
  // flush 会把窗口写回全屏 transform 覆盖回弹起点）
  if (state.gestureType !== 'BOTTOM_SWITCH') flushGestureRender();

  const { vx, vy } = getReleaseVelocity();
  const speed = Math.hypot(vx, vy);
  const last = state.drag.history[state.drag.history.length - 1] || { x: 0, y: 0 };
  const first = state.drag.history[0] || last;
  const dragDist = Math.hypot(last.x - first.x, last.y - first.y);
  const upwardDy = first.y - last.y;

  // 记录本次手势是否带位移：供触控分发器识别"拖拽收尾的 click"（如上滑关闭应用
  // 后的释放事件），避免被误判为对桌面图标的轻点而误开应用
  state.lastGestureMoved = dragDist > 12;
  state.lastGestureEndedAt = performance.now();

  // ---------- 分屏态底部手势结束 ----------
  if (splitDragMode && state.gestureType === 'BOTTOM') {
    splitDragMode = false;
    state.gestureType = 'NONE';

    // 停顿触发后台多任务（多任务打开时分屏会自动挂起，合并卡片组可见）
    if (isRecentPauseTriggered) {
      isRecentPauseTriggered = false;
      openRecentApps();
      return;
    }

    if (window.__splitGestures) {
      if (shouldDismissGesture(dragDist, speed, vy, upwardDy)) window.__splitGestures.dismiss();
      else window.__splitGestures.rebound();
    }
    return;
  }

  // ---------- v7.23 底部横滑快速切换（已由顶部 qs 收尾处理提交/回弹） ----------
  if (state.gestureType === 'BOTTOM_SWITCH') {
    state.gestureType = 'NONE';
    return;
  }

  // ---------- 底部手势结束 ----------
  if (state.gestureType === 'BOTTOM') {
    dom.triggerZone.classList.remove('holding-recents');

    // v8.62 #74：Transient taskbar 唤出段仲裁（TaskbarUnstashInputConsumer 四段分段·第一段独占）。
    // window.__tbTransientClaim = {state:'armed'|'fired', at} 由 taskbar-transient.js 在武装态
    // （应用内+平板+常驻栏已收纳）底部上滑时写入；fired = 已越过 nav 阈值（短边/80×4.5）。
    // AOSP 分段：nav→唤出任务栏 / app_window→移动应用窗口 / home_overview→Home·Overview 分界。
    // 本仲裁保证：已唤出且松手时上滑未达 app_window 阈值（短边/80×10）→ 不进概览、不关窗，
    // 回弹全屏（DoD「上滑不超过移动应用窗口阈值时不触发 #68 的概览」）；
    // 越过 app_window 阈值后的释放决策仍归 #68 原链路（四段合并设计留 #68 复用 taskbar-thresholds）。
    const tbClaim = (typeof window !== 'undefined') ? window.__tbTransientClaim : null;
    if (tbClaim && tbClaim.state === 'fired' && performance.now() - tbClaim.at < 3000) {
      const tShortSide = Math.min(window.innerWidth, window.innerHeight);
      const tThr = (typeof window.__tbTransientThresholds === 'function')
        ? window.__tbTransientThresholds(tShortSide) : null;
      const appWindowThr = tThr ? tThr.appWindow : 0;
      if (appWindowThr > 0 && upwardDy < appWindowThr) {
        window.__tbTransientClaim = null;
        isRecentPauseTriggered = false;
        // 回弹到全屏（与下方「距离不足」回弹同语义）
        const tbTargetX = window.innerWidth / 2 - state.iconCX;
        const tbTargetY = window.innerHeight / 2 - state.iconCY;
        state.posSpring.setTarget(tbTargetX, tbTargetY, vx * 0.2, vy * 0.2);
        state.scaleSpring.setTarget(1, speed * 0.002);
        retargetRadialField(1);
        startLoop(OPEN_PARAMS);
        state.gestureType = 'NONE';
        return;
      }
    }

    // 向上轻划或停顿触发后台多任务
    if (isRecentPauseTriggered || (state.isOpen && upwardDy > 50 && vy > -300 && speed < 520)) {
      isRecentPauseTriggered = false;
      const currentAppId = state.currentApp ? state.currentApp.id : null;
      // v7.46：把松指真实速度交给后台（flyAppToCard 弹簧初速继承）——
      // 全屏缩入卡片不再是「从静止重启」，接缝处动量连续
      const relV = getReleaseVelocity();
      openRecentApps(currentAppId, { vx: relV.vx, vy: relV.vy, vs: 0 });
      state.gestureType = 'NONE';
      return;
    }

    // 灵敏判定：距离达标、速度达标、向上快速甩动(flick)、或明显上滑位移
    if (shouldDismissGesture(dragDist, speed, vy, upwardDy)) {
      // v7.46 速度契约：直接传屏幕物理速度（px/s），量纲转换与钳制统一在
      // closeApp 内完成（旧实现此处 ×0.0012 再在 closeApp ×0.08，把
      // 3000px/s 甩动湮灭到 0.29px/s，投掷感归零）
      const scaleVel = clamp(-speed * SCALE_VEL_SCALE, -2.4, 0);
      closeApp(vx, vy, scaleVel);
    } else {
      // 回弹到全屏
      const targetX = window.innerWidth / 2 - state.iconCX;
      const targetY = window.innerHeight / 2 - state.iconCY;
      state.posSpring.setTarget(targetX, targetY, vx * 0.2, vy * 0.2);
      state.scaleSpring.setTarget(1, speed * 0.002);
      retargetRadialField(1);
      startLoop(OPEN_PARAMS);
    }
    state.gestureType = 'NONE';
    return;
  }

  // ---------- 边缘手势结束 ----------
  if (state.gestureType === 'EDGE_LEFT' || state.gestureType === 'EDGE_RIGHT') {
    // v7.49：未过方向确认的 pending 手势直接作废（页面从未动过，无视觉收尾）
    if (!edgeConfirmed) {
      edgeConfirmed = false;
      state.gestureType = 'NONE';
      return;
    }
    edgeConfirmed = false;
    // v7.8：page-like 全屏页交互式返回 —— 位移过半或速度达标提交，否则回弹（速度接力）
    if (ovBack) {
      overlayBackDrag = false;
      const rawDxOv = state.gestureType === 'EDGE_LEFT'
        ? (last.x - first.x)
        : (first.x - last.x);
      const screenWOv = window.innerWidth;
      const isCommitOv = rawDxOv > screenWOv * 0.5 || (speed > 400 && rawDxOv > 30);
      // 提交方向投影释放速度：EDGE_LEFT 提交方向 = +x，EDGE_RIGHT = -x
      const vRel = state.gestureType === 'EDGE_LEFT' ? vx : -vx;
      if (isCommitOv) { ovBack.commitGesture(vRel); backPill.commit(); }
      else { ovBack.cancelGesture(vRel); backPill.cancel(); }
      ovBack = null;
      state.gestureType = 'NONE';
      return;
    }
    // v7.28 页内预览返回收尾：提交判定阈值与全系统一致（位移 25% 屏宽 / 速度 400px/s + 30px）
    if (pbDrag) {
      const rawDxPb = state.gestureType === 'EDGE_LEFT'
        ? (last.x - first.x)
        : (first.x - last.x);
      const screenWPb = window.innerWidth;
      const isCommitPb = rawDxPb > screenWPb * 0.25 || (speed > 400 && rawDxPb > 30);
      const vRelPb = state.gestureType === 'EDGE_LEFT' ? vx : -vx;
      if (isCommitPb) backPill.commit(); else backPill.cancel();
      if (pbDrag.kind === 'iframe') {
        pbSend(pbDrag.win, { type: 'PB_GESTURE', phase: 'end', commit: isCommitPb, vx: vRelPb });
      } else if (typeof pbDrag.def.endGesture === 'function') {
        pbDrag.def.endGesture(isCommitPb, vRelPb);
      }
      pbDrag = null;
      state.gestureType = 'NONE';
      return;
    }
    const rawDx = state.gestureType === 'EDGE_LEFT'
      ? (last.x - first.x)
      : (first.x - last.x);
    const screenW = window.innerWidth;
    const isCommit = rawDx > screenW * 0.25 || (speed > 400 && rawDx > 30);

    if (state.navHistory.length > 1) {
      // 子页面导航 — 统一弹簧物理：提交 = 带释放速度弹出到上级；取消 = 带释放速度回弹
      // （速度换算：页面右移 1 屏宽 = 进度减少 1，dSubP/dt = -effVx/screenW）
      const effVx = state.gestureType === 'EDGE_LEFT' ? vx : -vx; // 朝弹出方向为正
      const springV = clamp(-effVx / screenW, -4, 4);
      if (isCommit) {
        backPill.commit();
        // fromGesture：保留手势方向/纵向偏移 —— 弹出飞离沿手指方向（左缘右滑右飞出，
        // 右缘左滑左飞出）；按钮触发（导航栏返回键）不带此标记，走规范右滑通道
        popSubPage(springV, { fromGesture: true });
      } else {
        backPill.cancel();
        state.popInProgress = false;
        state.subpageSpring.setTarget(1, springV);
        startLoop();
      }
    } else {
      // 根页面：关闭或回弹
      // v9.22 #191 差异 1：速度通道改归一化进度速度（progress/s，pill 内建
      // ProgressVelocityTracker 采样），距离通道（25% 屏宽）不变 ——
      // 速度阈值 = 400/(412−16)（旧像素口径在权威 412dp 阈值处等效，见文件头部注释）。
      // 窄视口下同一甩动不再因 thr=min(w,412) 压缩而灵敏度漂移。
      const progressVelocity = backPill.calculateVelocity(); // progress/s
      const isCommitRoot = rawDx > screenW * 0.25
        || (progressVelocity >= COMMIT_PROGRESS_VELOCITY && rawDx > 30);
      // §7.39 接线层统一：ACTION_UP 分派交给 pill 按 Controller L291-350 决定
      // （flingDistance/velocity 按原始事件投影坐标注入，同 isFlungAwayFromEdge 域）。
      // committed 为宿主业务判定的接线层门控，真源无对应物（见 A17_BACK_PANEL_TRUTH.md §四）。
      const pillActionUp = (committed) => backPill.onActionUp({
        flingDistance: rawDx,
        flingVelocity: state.gestureType === 'EDGE_LEFT' ? vx : -vx,
        minFlingVelocity: DISMISS_VEL, // scaledMinimumFlingVelocity 由宿主注入（framework res 在快照外）
        committed,
      });
      if (isCommitRoot) {
        pillActionUp(true);
        // v9.22 #191 差异 3：层可见性延迟到 commit（议题口径），移层挂 app-window-closed
        backBackground.showLayer();
        // #146 四期：commit ≠ 立即关窗 —— FlingOnBackAnimationCallback.onBackInvoked（kt L130-153）：
        // 起 FlingAnimation（friction=6，startValue = progress×100，startVelocity =
        // tracker xVelocity 同域 (progress×100)/s），滑行全程每帧 onBackProgressedCompat
        // → backSpec 求值 + 弹簧直写（容器变换跟手式摩擦滑行到满程），结束
        // onBackInvokedCompat → closeApp（收场速度契约 v7.46，仍传松手物理速度）。
        // lastBackEvent 为空（无 move 直接松手的退化路径）→ kt L149 else 分支直调
        // compat → closeApp 兑现，兜底自动成立。
        flingBackFlingActive = true;
        flingBackClosed = false; // 幂等门重置（新一轮 commit）
        flingBackReleaseVx = vx;
        flingBackReleaseVy = vy;
        flingBack.onBackInvoked();
      } else {
        // 用户取消（kt onBackCancelled 同构）：compat 置 flag + reset（清拖拽期喂点残留）
        flingBack.onBackCancelled();
        pillActionUp(false);
        backBackground.removeBackground(); // v9.22 #191：取消拆层复位（幂等）
        const targetX = window.innerWidth / 2 - state.iconCX;
        const targetY = window.innerHeight / 2 - state.iconCY;
        state.posSpring.setTarget(targetX, targetY, 0, 0);
        state.scaleSpring.setTarget(1, 0);
        retargetRadialField(1);
        startLoop(OPEN_PARAMS);
      }
    }
    state.gestureType = 'NONE';
  }
}

/** 初始化底部手势条高优先级事件监听器 */
export function initGestures() {
  const container = dom.gestureBarContainer || document.getElementById('gestureBarContainer');
  if (!container) return;

  // v9.22 #191：关闭收场完成 → 拆背景层 + 复位状态栏外观（removeBackground L113-123；
  // app-window.js L838 关窗终点广播，含动画终点解锁点）
  document.addEventListener('app-window-closed', () => backBackground.removeBackground());

  // v7.23 调试钩子：快速切换判定内部状态透视（不影响生产逻辑）
  if (typeof window !== 'undefined' && !window.__qsDebug) {
    window.__qsDebug = () => ({
      active: qs.active,
      eligible: quickSwitchEligible(),
      gestureType: state.gestureType,
      dragActive: state.drag.active,
      isDragging: state.isDragging,
      isClosing: state.isClosing,
      isOpen: state.isOpen,
      scale: Number(state.scaleSpring.x.toFixed(4)),
      recentPause: isRecentPauseTriggered,
      pullPanels: isPullPanelsActive(),
      // #146 四期：fling 滑行无头观测钩子（v145 __lockTest.fold 同范式）——
      // fling=滑行期标志；flingAnim=滑行动画内部值（×100 域）与速度
      fling: flingBackFlingActive,
      flingAnim: flingBack.backInvokedFlingAnim
        ? { value: Number(flingBack.backInvokedFlingAnim.mValue.toFixed(3)), vel: Number(flingBack.backInvokedFlingAnim.mVelocity.toFixed(3)) }
        : null,
      recentsActive: !!(document.getElementById('recentAppsOverlay') || {}).classList?.contains?.('active')
        || !!(document.getElementById('recentAppsOverlay') && document.getElementById('recentAppsOverlay').classList.contains('active')),
    });
  }

  container.addEventListener('pointerdown', (e) => {
    // 注意：这里不能 preventDefault —— 取消 pointerdown 会抑制后续整条鼠标兼容事件链
    // （mousedown/mousemove/mouseup 全部不再派发），鼠标拖拽会卡死在 dragging 状态。
    // 文本选择已由容器上的 user-select:none 兜底，无需 preventDefault。
    onDown(e.clientX, e.clientY, 'BOTTOM');
  });

  container.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches[0]) {
      e.preventDefault();
      e.stopPropagation();
      onDown(e.touches[0].clientX, e.touches[0].clientY, 'BOTTOM');
    }
  }, { passive: false });
}
