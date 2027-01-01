// ==================== recent-apps.js — Android 16 / Pixel 10 MD3 3D堆叠流式多任务后台 ====================
//
// 核心亮点:
//   1. 3D 深度堆叠视差与景深虚化引擎 (3D Stacked Coverflow with continuous parametric interpolation & depth blur)
//   2. 真正的连续流式拖拽 (Continuous fluid touch dragging) — 卡片跟随手指位移连续无级滑动，1:1 像素级跟手
//   3. 动力学惯性滚动与高精度弹簧对齐 (Inertia Momentum & RK4 Spring Snapping)
//   4. 从后台卡片直接几何展开至全屏 (Point-to-Point Card-to-Fullscreen Launch) — 彻底消除跳变，指哪打哪
//   5. 优雅错峰入场与波浪式全部清除顺程 (Staggered Phase Sequences & Wave Clear All)
//   6. 实时比例映射真应用视口 (Proportional Scaled Live App Miniature Viewport without clipping)
//   7. 100% 纯矢量 SVG UI 元素与 MD3 动态动态色彩驱动

import { initialApps } from './apps-data.js';
import { openApp, closeApp, flyAppToCard } from './app-window.js';
import { getAppIconSVG } from './app-icons.js';
import { createDynamicIconHTML } from './dynamic-icons.js';
import { state } from './state.js';
import { clamp } from './utils.js';
import { destroyAppInstance, clearAllAppInstances } from './page-stack.js';
import { restoreDesktopAfterBatchClear } from './app-window.js';
import { ICONS } from './icons.js';
// v7.46 统一动效编排器：弹簧值补间 / 速度倍率时长 / 曲线令牌（retire 手写贝塞尔家族）
import { tweenValue, dur, after, cssEase } from './motion.js';
import { makeSpringParams } from './spring.js';
import { scaleAnimSpeed } from './animation-presets.js';
// v7.65：后台卡片样式偏好（3D 轮播 ↔ 经典平铺）单一真源
import { getDesktopPrefs } from './desktop-prefs.js';
// v9.94 #196：截屏 Shelf 全生命周期 + 录屏准出状态机（AOSP SystemUI 双域同构，纯逻辑层）
import { createScreenshotShelf, SHELF_SWIPE, SCREENSHOT_EVENT, isScreenshotSoundAt } from './aosp/screenshot-shelf.js';
import { createRecordingController, AUDIO_SOURCES, COUNTDOWN_DELAY_MS, COUNTDOWN_INTERVAL_MS } from './aosp/screen-record-dialog.js';
// v11.50 #94 二期：光栅源（DOM→SVG→Canvas）+ Markup 浮层（EDIT intent）+ ImageExporter 网页等价单源
import { rasterizeViewport, openMarkupEditor } from './screenshot-markup.js';
import { SCREENSHOTS_DIR, screenshotFileName, sidecarPathFor, validateExport, shouldAutoSave } from './aosp/image-exporter.js';
import { playSfx } from './sound-haptics.js';
// #98 屏幕固定：AOSP ScreenPinningRequest/Notify 同构（状态机/提示节流单例桥 + 纯函数）
import { pinCtl, pinNotify, PINNING_STRINGS } from './screen-pinning.js';
import { buildPromptBullets, resolveDescriptionVariant } from './aosp/screen-pinning.js';

// v7.50 拆分：卡片预览内容构建 → recent-preview.js（纯 HTML 构建，无手势/生命周期）
import { buildColdTaskHTML, getAppPreviewContentHTML } from './recent-preview.js';

let recentAppsList = ['msg', 'game2048', 'settings', 'camera', 'photo', 'music', 'weather'];

/**
 * v7.65/v7.67：后台卡片样式（桌面偏好单一真源）——
 *  'carousel' = 3D 堆叠轮播（默认，MD3 Expressive 深度视差）
 *  'classic'  = 传统安卓卡片平铺（Android 5–9 同构：正对镜头的平面卡片横向依次排列，
 *               无 rotateY 侧转、无 translateZ 景深、无侧卡虚化，仅靠 x 位移错位）
 *  'tablet'   = 平板网格（Android 12L+ 大屏 Overview 同构：前台大卡居右等比呈现、
 *               垂直居中，历史卡片恒两排网格排其左侧、右端贴焦点卡向左生长，
 *               两排 + 行距 = 焦点卡高；零滚动全可见）
 */
function isClassicRecents() {
  try { return getDesktopPrefs().recentsStyle === 'classic'; } catch (e) { return false; }
}

/** v7.67/v7.68：平板网格布局判定（Android 12L+ 大屏 Overview 同构） */
function isTabletRecents() {
  try { return getDesktopPrefs().recentsStyle === 'tablet'; } catch (e) { return false; }
}

/** deck 类名同步：openRecentApps / 偏好变更时调用（幂等） */
function applyDeckStyleClass() {
  const deck = document.getElementById('recentCardsDeck');
  if (!deck) return;
  deck.classList.toggle('deck-classic', isClassicRecents());
  deck.classList.toggle('deck-tablet', isTabletRecents());
}

/**
 * v7.68：平板形态动作行 1:1 AOSP 大屏 Overview ——
 * 截屏/分屏/分享/全部清除四枚 pill 从「横贯容器底部居中」改为
 * 「贴焦点卡正下方、右缘与焦点卡对齐」（AOSP OverviewActionsView 在大屏
 * 随焦点任务尺寸矩形定位；calculateTaskSize 的 rect 即焦点卡带）。
 * 非平板 / 空列表 / 未传度量时全量复位为常规流式布局（幂等，可安全反复调）。
 * @param {object|null} M getCardMetrics() 度量（null = 强制复位）
 */
function syncTabletActionRow(M) {
  const actionsRow = document.getElementById('recentActionsRow');
  if (!actionsRow) return;
  if (!M || !isTabletRecents() || recentAppsList.length === 0) {
    actionsRow.style.position = '';
    actionsRow.style.top = '';
    actionsRow.style.right = '';
    actionsRow.style.left = '';
    actionsRow.style.margin = '';
    return;
  }
  const deck = document.getElementById('recentCardsDeck');
  const container = actionsRow.offsetParent || document.getElementById('recentAppsContainer');
  // 两段式测量：先把动作行摘出 flex 流（provisional absolute）再强制布局测量 ——
  // 否则 deckRect.top 含动作行自身占位，摘出后 deck 重新居中，测量值过期（实测偏 30px）。
  actionsRow.style.position = 'absolute';
  actionsRow.style.top = '0px';
  actionsRow.style.right = '0px';
  actionsRow.style.left = 'auto';
  actionsRow.style.margin = '0';
  // 坐标系换算：卡片经 translate3d 逃逸 .recent-apps-container 的 max-width:540px
  // 横跨全视口，而 absolute 动作行的包含块是容器 —— 必须用 getBoundingClientRect
  // 把「视口坐标的目标位姿」换算成「容器相对坐标」，否则右缘/顶部双重错位。
  const cRect = container ? container.getBoundingClientRect() : { top: 0, right: M.winW };
  const deckRect = deck ? deck.getBoundingClientRect() : null;
  // 带底（视口 y）= deck 顶 + deckH/2 + focusH/2
  const bandBottomVp = (deckRect ? deckRect.top : 0) + M.deckH / 2 + M.totalH / 2;
  const margin = Math.max(20, Math.round(M.winW * 0.025));
  actionsRow.style.top = `${Math.round(bandBottomVp - cRect.top + 14)}px`;
  actionsRow.style.right = `${Math.round(cRect.right - (M.winW - margin))}px`;
}

// 偏好应在后台打开期间被修改 → 实时切换布局并重写一轮变换
if (typeof window !== 'undefined') {
  window.addEventListener('desktop-prefs-changed', (e) => {
    if (!e || !e.detail || e.detail.key !== 'recentsStyle') return;
    applyDeckStyleClass();
    if (document.getElementById('recentAppsOverlay')?.classList.contains('active')) {
      updateCardsTransform(scrollOffset);
      syncTabletActionRow(getCardMetrics()); // v7.68：动作行随形态热切换重定位
    } else {
      syncTabletActionRow(null); // 关闭态切换：复位常规流式布局
    }
  });
}

// v7.63（issue #8 复发根修）：从应用内进后台时窗口 flyAppToCard 缩入卡片挂起
//（.open 摘除、isOpen 仍 true）—— 记录挂起来源应用，closeRecentApps 关场结算用。
// 此前空白点按/返回键/Esc 关场只摘 overlay：桌面残留「应用打开背景态」
//（scale(0.95)+虚化+图标 launch-hidden+页点/glance/搜索隐藏）= 空白壁纸只剩 Dock
// 的故障帧（issue #8 shot2），且该路径无 visibilitychange，visibility-heal 不触发。
let recentsSuspendedFromApp = null;
let recentsSettledTimer = 0; // v8.95（#86-H2）：bf 落定态调度定时器

// ---------- 分屏联动小工具（消除三处重复探测/导入） ----------
function getSplitInfo() {
  return (typeof window !== 'undefined' && window.__splitInfo) ? window.__splitInfo() : { active: false };
}
function exitSplitSilently() {
  // 显式销毁语义（清除全部/销毁卡片组）：不保存组合；浮层多已隐藏 → 即时收尾
  import('./split-screen.js').then((m) => { try { m.exitSplit({ instant: true }); } catch (e) {} }).catch(() => {});
}
function combineSplitSilently() {
  // v7.33：其它应用顶替分屏 → 组合保存（配对不丢失，桌面组合图标可再次展开）
  import('./split-screen.js').then((m) => { try { m.combineExit({ silent: true }); } catch (e) {} }).catch(() => {});
}
function toast(msg, icon) {
  if (window.showSystemToast) window.showSystemToast(msg, icon);
}
function vibrate(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

// 物理与交互状态
let scrollOffset = 0;           // 当前浮点滑动坐标 (0.0 = 第0张卡片居中)
let targetScrollOffset = 0;     // 目标滚动坐标
let isDraggingDeck = false;
let isCardVerticalDismiss = false;
let dismissCardIdx = -1;
let dismissCardEl = null;

let startX = 0;
let startY = 0;
let lastX = 0;
let lastY = 0;
let lastMoveTime = 0;
let velocityX = 0;
let velocityY = 0;
let dragStartScroll = 0;
let cardStartY = 0;

let animationRafId = null;
// v7.46：deck 惯性吸附弹簧（替代 quartic 定时补间 —— 甩出速度不再被丢弃，
// 松手后卡片沿真实物理曲线滑向焦点，中途重定向/拖拽打断均保速度连续）
let deckSettleTween = null;
// 松指水平速度（px/s，由 pointermove 的 velocityX px/ms ×1000 实时写入，吸附弹簧消费一次即清零）
let flingVelocityPx = 0;
/** 拖拽灵敏度已退役：v7.67 起换算统一用 getCardMetrics().stepPx（渲染步长单一真源，1:1 跟手） */

/**
 * 卡片度量（单一真源，渲染与逐帧变换共用）：
 * 预览区 = 设备真实视口的等比缩放，宽高比与屏幕 1:1 对应 ——
 * 后台卡片就是整机屏幕的缩小版，与真实设备观感完全一致。
 */
function getCardMetrics() {
  const winW = window.innerWidth || 390;
  const winH = window.innerHeight || 844;
  // v7.67：平板大屏（≥768px，与 TABLET_MIN_WIDTH 同源）放宽预览上限 ——
  // 360/320 封顶是手机横屏预算；1280 宽平板下焦点卡只占 28% 屏宽（AOSP ≈ 55%），
  // 且网格历史卡被行数压缩后会更小（79×59 实测过小），上限放宽到 560/480。
  const tablet = winW >= 768;
  let previewW, previewH;
  if (winW >= winH) {
    // 横屏：先按宽度预算，高随真实比例
    previewW = clamp(Math.round(winW * 0.42), 220, tablet ? 560 : 360);
    previewH = clamp(Math.round(previewW * (winH / winW)), 150, tablet ? 480 : 320);
  } else {
    // 竖屏：先按高度预算，宽随真实比例
    previewH = clamp(Math.round(winH * 0.44), 250, 470);
    previewW = clamp(Math.round(previewH * (winW / winH)), 150, 340);
  }
  // v7.67：步长按形态分化 ——
  //   carousel 堆叠节奏 0.86×卡宽（侧卡重叠式轮播）；
  //   classic 平铺 = 卡宽 + 16px 间隙（完整排列零重叠 —— 修复平铺下邻卡互相压边、
  //   第 3 张起完全溢出视口的「只见一张卡」问题；0.86 堆叠步长是轮播专用，平铺沿用会互相遮挡）
  const classic = isClassicRecents() || isTabletRecents();
  const totalH = previewH + 44; // 预览区 + 头部
  // v7.67：deck 高度预算 —— 平板网格需容纳多行历史卡（视口 86% 封顶），
  // 单排形态（carousel/classic）= 卡高 + 26。
  // 旧预算单排化导致平板 4 行历史格被压到 0.22 缩放（79×59 实测过小）。
  const deckH = isTabletRecents() ? Math.round(winH * 0.86) : totalH + 26;
  return {
    winW, winH, previewW, previewH,
    baseW: winW, baseH: winH,
    scale: previewW / winW,
    stepPx: classic ? previewW + 16 : Math.round(previewW * 0.86),
    totalH,
    deckH,
  };
}

/** 纯矢量 SVG 统一图标库定义 */
const VECTOR_ICONS = {
  close: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
  screenshot: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>`,
  share: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>`,
  clearAll: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`,
  splitScreen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="3" y1="12" x2="21" y2="12"/></svg>`,
  // #98：Material Icons push_pin 真身 pathData（AOSP recents 固定入口图标）
  pin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg>`,
  emptyDeck: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;">
    <rect x="25" y="15" width="70" height="90" rx="16" fill="var(--md-primary-container, #006B5A)" opacity="0.3" transform="rotate(-10 60 60)"/>
    <rect x="25" y="15" width="70" height="90" rx="16" fill="var(--md-secondary-container, #3F4C47)" opacity="0.5" transform="rotate(10 60 60)"/>
    <rect x="28" y="15" width="64" height="90" rx="16" fill="var(--md-surface-container-high, #1F2937)" stroke="var(--md-primary, #7DF8DB)" stroke-width="2.5"/>
    <circle cx="60" cy="45" r="14" fill="var(--md-primary, #7DF8DB)"/>
    <rect x="42" y="68" width="36" height="6" rx="3" fill="var(--md-on-surface, #fff)" opacity="0.8"/>
    <rect x="48" y="78" width="24" height="4" rx="2" fill="var(--md-on-surface-variant, #94a3b8)" opacity="0.6"/>
  </svg>`
};

/** 初始化多任务后台 */
export function initRecentApps() {
  createRecentAppsOverlayDOM();
  // v7.9：Esc 关闭桥 —— performance.js 走完整关闭（复位分屏配对/恢复挂起会话/清 rAF），
  // 不再裸删 active class
  window.__closeRecentApps = closeRecentApps;
  // v7.23：打开桥（E2E / 系统侧直连；与 __closeRecentApps 对称）
  window.__openRecentApps = openRecentApps;
}

/** 记录应用打开历史 (推入栈顶并去重) */
export function recordAppOpened(appId) {
  if (!appId) return;
  if (typeof window !== 'undefined') window.__lastRecordedApp = appId; // 测试钩子（v7.5 defer 验证用）
  recentAppsList = recentAppsList.filter(id => id !== appId);
  recentAppsList.unshift(appId);
  if (recentAppsList.length > 8) recentAppsList.pop(); // #68 验收：任务数上限 8 张卡（v8.57 由 10 收紧）
  // v7.53：Dock 最近应用槽跟随最近列表刷新（dock.js 监听广播）
  try { window.dispatchEvent(new CustomEvent('dock-refresh-requested', { detail: { appId } })); } catch (e) {}
}

/** 获取最近应用列表 */
export function getRecentAppsList() {
  return recentAppsList;
}

/** 创建后台多任务 DOM 骨架 */
function createRecentAppsOverlayDOM() {
  let overlay = document.getElementById('recentAppsOverlay');
  if (overlay) return;

  overlay = document.createElement('div');
  overlay.id = 'recentAppsOverlay';
  overlay.className = 'recent-apps-overlay';
  overlay.innerHTML = `
    <div class="recent-apps-container" id="recentAppsContainer">
      <div class="recent-cards-deck" id="recentCardsDeck"></div>
      <div class="recent-actions-row" id="recentActionsRow">
        <button class="recent-action-pill" id="recentScreenshotBtn">
          ${VECTOR_ICONS.screenshot}
          <span>截屏</span>
        </button>
        <button class="recent-action-pill" id="recentSplitBtn">
          ${VECTOR_ICONS.splitScreen}
          <span>分屏</span>
        </button>
        <button class="recent-action-pill" id="recentShareBtn">
          ${VECTOR_ICONS.share}
          <span>分享</span>
        </button>
        <button class="recent-action-pill" id="recentPinBtn">
          ${VECTOR_ICONS.pin}
          <span>固定</span>
        </button>
        <button class="recent-clear-all-btn" id="recentClearAllBtn">
          ${VECTOR_ICONS.clearAll}
          <span>全部清除</span>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // 绑定空白区域点击关闭
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target === document.getElementById('recentAppsContainer')) {
      closeRecentApps();
    }
  });

  // 绑定全部清除 — 波浪形级联飞出动画顺程
  document.getElementById('recentClearAllBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    executeWaveClearAll();
  });

  // 截屏 / 分屏 / 分享响应
  document.getElementById('recentScreenshotBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    captureScreenshot('recent-apps');
  });

  document.getElementById('recentSplitBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const overlay = document.getElementById('recentAppsOverlay');
    // 已处于配对模式：再次点击取消
    if (overlay.classList.contains('split-picking')) {
      overlay.classList.remove('split-picking');
      import('./split-screen.js').then((m) => m.cancelPickMode()).catch(() => {});
      if (window.showSystemToast) window.showSystemToast('已取消分屏配对', ICONS.picture_in_picture);
      return;
    }
    if (recentAppsList.length < 2) {
      if (window.showSystemToast) window.showSystemToast('分屏需要至少两个后台应用', ICONS.picture_in_picture);
      return;
    }
    // 以当前焦点卡片作为分屏第一个应用，进入点选配对模式
    const focusedId = recentAppsList[clamp(Math.round(scrollOffset), 0, recentAppsList.length - 1)];
    if (!focusedId) {
      if (window.showSystemToast) window.showSystemToast('请先选择一个分屏应用', ICONS.picture_in_picture);
      return;
    }
    overlay.classList.add('split-picking');
    import('./split-screen.js').then((m) => m.enterPickMode(focusedId)).catch(() => {});
    if (navigator.vibrate) navigator.vibrate(15);
    if (window.showSystemToast) window.showSystemToast('已选定第一个应用，点选另一张卡片组成分屏', ICONS.picture_in_picture);
  });

  document.getElementById('recentShareBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.showSystemToast) window.showSystemToast('正在调起 Pixel 快速分享...', ICONS.link);
  });

  // #98 屏幕固定：固定焦点卡片（AOSP recents pin 入口 → showPrompt 确认面板）
  document.getElementById('recentPinBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    showPinningPrompt();
  });

  // 绑定 Deck 的连续手势引擎
  bindDeckGestureEvents();
}

// ==================== #98 屏幕固定（AOSP ScreenPinningRequest/Notify 同构） ====================

/** 焦点卡片 appId（与分屏配对入口同款取法：滚动偏移对齐当前居中卡） */
function focusedRecentAppId() {
  const id = recentAppsList[clamp(Math.round(scrollOffset), 0, recentAppsList.length - 1)];
  return id || null;
}

/** escape toast（md3 融合导航裁决，aosp/screen-pinning.js 头注①：非手势导航、
    recents 键可见 → 恒用 screen_pinning_toast 变体；1s 节流内静默） */
export function escapeToastOnce() {
  const key = pinNotify.showEscapeToast(false, true);
  if (key && window.showSystemToast) window.showSystemToast(PINNING_STRINGS[key]);
  return !!key;
}

/** 移除确认面板（ScreenPinningRequest.clearPrompt 同义） */
function removePinningPrompt() {
  const el = document.getElementById('spPromptOverlay');
  if (el) el.remove();
}

/** 确认固定（ScreenPinningRequest L188-193 onClick ok 分支同构：
    startSystemLockTaskMode(taskId) → clearPrompt；随后收场 recents 并恢复固定应用全屏） */
function confirmPinning(taskId) {
  const verdict = pinCtl.confirmPrompt(taskId);
  removePinningPrompt();
  if (!verdict) return;
  closeRecentApps();
  document.body.dataset.pinned = taskId || '';
  if (window.showSystemToast) window.showSystemToast(PINNING_STRINGS.screen_pinning_start);
  // AOSP 固定后呈现该任务：从卡片几何恢复全屏（openApp 对 iconEl null 容忍，
  // 动画源退化；延时避开 recents 收场动画窗）
  const idx = initialApps.findIndex((a) => a.id === taskId);
  if (idx !== -1) setTimeout(() => { try { openApp(idx, null); } catch (e) {} }, 100);
}

/** 确认面板（ScreenPinningRequest L139-156 showPrompt + L205-353 RequestWindowView 同构：
    全屏半透明背景 1000ms 渐入 + 底部面板 OFFSET 96dp 上移 300ms DecelerateInterpolator；
    三 bullets 描述（L334-346）+ Got it/No thanks 双钮；AOSP 逐字语义：点背景 = 确认
    （RequestWindowView setOnClickListener，mRequestWindow === v 走 ok 分支 L188）。 */
function showPinningPrompt() {
  const taskId = focusedRecentAppId();
  if (!taskId) return;
  if (!pinCtl.requestPrompt(taskId, true)) return;   // 已 pinned：请求拒绝，静默
  removePinningPrompt();
  const app = initialApps.find((a) => a.id === taskId);
  // 描述变体（L307-323 同构）：md3 融合导航 = 非手势 + overview 可见 + 无触控探索
  const descKey = resolveDescriptionVariant({ isGestural: false, overviewEnabled: true, touchExploration: false });
  const bullets = buildPromptBullets(descKey);
  const overlay = document.createElement('div');
  overlay.id = 'spPromptOverlay';
  overlay.className = 'sp-prompt-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', PINNING_STRINGS.screen_pinning_title);
  overlay.innerHTML = `
    <div class="sp-prompt">
      <div class="sp-prompt-title">${PINNING_STRINGS.screen_pinning_title}</div>
      <div class="sp-prompt-app">${getAppIconSVG(taskId)}<span>${app ? app.name : taskId}</span></div>
      <ul class="sp-prompt-desc">
        <li>${PINNING_STRINGS[bullets[0]]}</li>
        <li>${PINNING_STRINGS.screen_pinning_exposes_personal_data}</li>
        <li>${PINNING_STRINGS.screen_pinning_can_open_other_apps}</li>
      </ul>
      <div class="sp-prompt-actions">
        <button class="sp-prompt-btn" data-sp="cancel">${PINNING_STRINGS.screen_pinning_negative}</button>
        <button class="sp-prompt-btn sp-prompt-ok" data-sp="ok">${PINNING_STRINGS.screen_pinning_positive}</button>
      </div>
    </div>
  `;
  // 按钮：确认 / 取消（stopPropagation 防触发背景确认）
  overlay.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sp]');
    if (btn) {
      e.stopPropagation();
      if (btn.dataset.sp === 'ok') confirmPinning(taskId);
      else { pinCtl.cancelPrompt(); removePinningPrompt(); }
      return;
    }
    // AOSP 逐字语义：点背景（mRequestWindow 本体）= 确认（RequestWindowView onClick）
    confirmPinning(taskId);
  });
  document.body.appendChild(overlay);
}

/** 退出屏幕固定（nav-bar 长按返回唯一通道消费；AOSP stopLockTaskMode 语义位） */
export function exitScreenPinning() {
  const verdict = pinCtl.exitAttempt();
  if (verdict.exited) {
    delete document.body.dataset.pinned;
    if (window.showSystemToast) window.showSystemToast(PINNING_STRINGS.screen_pinning_exit);
  }
  return verdict.exited;
}

/** 执行波浪式全部清除顺程 */
function executeWaveClearAll() {
  const cards = Array.from(document.querySelectorAll('.recent-app-card'));
  if (cards.length === 0) {
    closeRecentApps();
    return;
  }

  vibrate([15, 30, 15]);

  // 从当前焦点卡片向两翼波浪式飞出（v7.46：延时随速度倍率缩放）
  const centerIdx = Math.round(scrollOffset);
  cards.forEach((card, i) => {
    const distFromCenter = Math.abs(i - centerIdx);
    const delayMs = distFromCenter * 45;
    after(delayMs, () => {
      card.classList.add('card-dismissing');
      card.style.transform = `translate3d(0, -140%, 0) scale(0.65) rotateZ(${(i % 2 === 0 ? -6 : 6)}deg)`;
      card.style.opacity = '0';
    });
  });

  const totalTime = cards.length * 45 + 260;
  after(totalTime, () => {
    // 分屏会话在场：先静默退出分屏（窗格随波浪清除一并销毁）
    if (getSplitInfo().active) exitSplitSilently();
    // v7.53：隐藏会话（组合退场保活）随清空全部一并销毁
    try { window.__splitDestroyParked && window.__splitDestroyParked(); } catch (e) {}
    recentsSuspendedFromApp = null; // v7.63：清空后无挂起可言，防关场结算误恢复
    recentAppsList = [];
    clearAllAppInstances();
    renderRecentCards();
    after(180, () => {
      closeRecentApps();
      // v7.48：清空全部不走 closeApp 动画，桌面残留应用打开背景态
      // （scale(0.95)+虚化+图标隐藏）—— 强制复位为闲置桌面，消灭空白闪现
      try { restoreDesktopAfterBatchClear(); } catch (e) {}
      toast('已清除所有后台任务', ICONS.clear_all);
    });
  });
}


/** 渲染并布局所有 3D 堆叠卡片（keyed 复用：已有卡片不重建，预览 iframe 零白闪） */
export function renderRecentCards() {
  const deck = document.getElementById('recentCardsDeck');
  const actionsRow = document.getElementById('recentActionsRow');
  if (!deck) return;

  if (recentAppsList.length === 0) {
    deck.innerHTML = `
      <div class="recent-empty-state">
        <div class="recent-empty-illustration">${VECTOR_ICONS.emptyDeck}</div>
        <div style="font-size:var(--md-typescale-body-large-size);font-weight:var(--md-typescale-title-medium-weight);letter-spacing:0.2px;">暂无运行中的后台任务</div>
        <!-- v7.47：副标题 opacity 0.65 在深色壁纸/暗化遮罩上几乎不可读（issue #6 img4）
             → 提到 0.82 并显式指定 on-surface 色 -->
        <div style="font-size:var(--md-typescale-body-small-size);opacity:0.82;color:var(--md-on-surface,#fff);margin-top:6px;">打开的应用将在此处以等比微缩视口呈现</div>
      </div>
    `;
    if (actionsRow) {
      actionsRow.style.display = 'none';
      syncTabletActionRow(null); // v7.68：空态复位动作行定位
    }
    return;
  }

  if (actionsRow) actionsRow.style.display = 'flex';

  const M = getCardMetrics();
  // deck 高度随真实视口卡片自适应（真实尺寸等比缩放后不再固定 440px）；
  // v7.67 平板网格：deck 扩到视口 86% 预算以容纳多行历史卡（布局引擎同源 M.deckH）
  deck.style.height = `${M.deckH}px`;
  syncTabletActionRow(M); // v7.68：平板形态动作行贴焦点卡下方（AOSP 大屏同构）

  // 清掉可能的空状态占位
  const emptyState = deck.querySelector('.recent-empty-state');
  if (emptyState) emptyState.remove();

  // —— 任务条目：分屏会话激活时把成对应用合并为一张卡片组 ——
  const entries = buildEntries();

  // —— Keyed 复用：同 key 且尺寸档位未变的卡片原样保留（预览 iframe 不重建）——
  const existing = new Map();
  Array.from(deck.querySelectorAll('.recent-app-card')).forEach((c) => existing.set(c.dataset.appId, c));
  const keepSet = new Set();
  entries.forEach((entry) => {
    const key = typeof entry === 'string' ? entry : entry.key;
    const card = existing.get(key);
    if (card && card.dataset.pw === String(M.previewW) && card.dataset.ph === String(M.previewH)) {
      keepSet.add(key);
    }
  });
  // 移除已不在任务条目中的卡片
  existing.forEach((card, key) => {
    if (!entries.some((e) => (typeof e === 'string' ? e : e.key) === key)) card.remove();
  });

  // 仅新建缺失 / 尺寸档位变化的卡片
  entries.forEach((entry, idx) => {
    const key = typeof entry === 'string' ? entry : entry.key;
    if (keepSet.has(key)) {
      existing.get(key).dataset.idx = String(idx);
      return;
    }
    existing.get(key)?.remove(); // 尺寸档位变化 → 旧卡重建

    const div = typeof entry === 'string'
      ? buildAppCard(entry, idx, M)
      : buildSplitGroupCard(entry, idx, M);
    deck.appendChild(div);
  });

  // fix(audit-E): keyed 复用此前只更新 dataset.idx 不重排 DOM —— updateCardsTransform
  // 按 querySelectorAll 的 DOM 枚举序定位（delta = idx - offset），dataset.idx 却是逻辑序，
  // 两者脱钩后焦点卡不居中、点击判定错乱、zoomToCard 量到侧位卡矩形、分屏配对选错应用。
  // 复用命中时按 entries 顺序 insertBefore 重排卡片 DOM：节点原样保留（预览 iframe 不重建、
  // identity 不变），仅在顺序实际变化时移动；此后 DOM 枚举序 ≡ 逻辑序，
  // updateCardsTransform / 点击判定 / settleDeckAfterPrune 的 DOM 枚举重编自然一致。
  {
    const cardByKey = new Map();
    deck.querySelectorAll('.recent-app-card').forEach((c) => cardByKey.set(c.dataset.appId, c));
    let anchor = null;
    entries.forEach((entry) => {
      const key = typeof entry === 'string' ? entry : entry.key;
      const card = cardByKey.get(key);
      if (!card) return;
      const expected = anchor ? anchor.nextElementSibling : deck.firstElementChild;
      if (card !== expected) {
        deck.insertBefore(card, anchor ? anchor.nextSibling : deck.firstChild);
      }
      anchor = card;
    });
  }

  // 绑定卡片关闭按钮（每个卡片元素只绑一次；分屏组走独立关闭链路）
  deck.querySelectorAll('.recent-app-card').forEach(card => {
    if (card.dataset.closeBound === '1') return;
    card.dataset.closeBound = '1';
    const btn = card.querySelector('.recent-card-close');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (card.dataset.splitApps) {
        const [aId, bId] = card.dataset.splitApps.split('|');
        dismissSplitGroup(aId, bId);
      } else {
        dismissSingleCardByAppId(card.dataset.appId);
      }
    });
  });

  // 立即刷新卡片 3D 堆叠物理空间位置
  updateCardsTransform(scrollOffset);
}

/**
 * 构建任务条目列表：分屏会话激活且成对应用都在后台时，
 * 产出一张合并卡片组条目（key = split:aId|bId），其余为普通 appId 字符串。
 */
function buildEntries() {
  const split = (typeof window !== 'undefined' && window.__splitInfo) ? window.__splitInfo() : { active: false };

  // 1. 获取持久化保存的多组分屏记录（Android 16 App Pair 存储中心）
  let savedGroups = [];
  try {
    const raw = JSON.parse(localStorage.getItem('aosp-desktop:split-groups') || '[]');
    if (Array.isArray(raw)) savedGroups = raw;
  } catch (e) {}

  // 2. 如果当前有前台活跃分屏，合并确保其置顶且数据最新
  if (split.active) {
    const id = [split.appAId, split.appBId].sort().join('|');
    const existingIdx = savedGroups.findIndex(g => g.id === id);
    const activeGroup = {
      id,
      aId: split.appAId,
      bId: split.appBId,
      axis: split.axis || 'y',
      ratio: split.ratio || 0.5,
      ts: Date.now(),
    };
    if (existingIdx !== -1) savedGroups[existingIdx] = activeGroup;
    else savedGroups.unshift(activeGroup);
  }

  // 3. 构建多组分屏映射与去重
  const appToGroup = new Map();
  savedGroups.forEach((g) => {
    if (g.aId && g.bId && g.aId !== g.bId) {
      appToGroup.set(g.aId, g);
      appToGroup.set(g.bId, g);
    }
  });

  const entries = [];
  const handledGroupIds = new Set();
  const handledAppIds = new Set();

  // 若当前分屏活跃，置于任务流首位
  if (split.active) {
    const activeKey = `split:${split.appAId}|${split.appBId}`;
    const activeId = [split.appAId, split.appBId].sort().join('|');
    handledGroupIds.add(activeId);
    handledAppIds.add(split.appAId);
    handledAppIds.add(split.appBId);
    entries.push({
      key: activeKey,
      aId: split.appAId,
      bId: split.appBId,
      axis: split.axis || 'y',
      ratio: split.ratio || 0.5,
    });
  }

  // 遍历最近任务列表，将成对应用直接合并为分屏组合卡片
  recentAppsList.forEach((appId) => {
    if (handledAppIds.has(appId)) return;
    const group = appToGroup.get(appId);
    if (group) {
      if (!handledGroupIds.has(group.id)) {
        handledGroupIds.add(group.id);
        handledAppIds.add(group.aId);
        handledAppIds.add(group.bId);
        entries.push({
          key: `split:${group.aId}|${group.bId}`,
          aId: group.aId,
          bId: group.bId,
          axis: group.axis || 'y',
          ratio: group.ratio || 0.5,
        });
      }
    } else {
      handledAppIds.add(appId);
      entries.push(appId);
    }
  });

  // 对于 savedGroups 中保存的其他分屏组（若尚未展示），一并呈现于后台卡片池
  savedGroups.forEach((g) => {
    if (!handledGroupIds.has(g.id)) {
      handledGroupIds.add(g.id);
      entries.push({
        key: `split:${g.aId}|${g.bId}`,
        aId: g.aId,
        bId: g.bId,
        axis: g.axis || 'y',
        ratio: g.ratio || 0.5,
      });
    }
  });

  return entries;
}

/** 构建普通应用卡片（真实视口等比缩放预览） */
function buildAppCard(appId, idx, M) {
  const app = initialApps.find(a => a.id === appId) || { id: appId, name: appId };
  const iconHTML = app.type ? createDynamicIconHTML(app.type, false) : getAppIconSVG(app.id || appId);
  const previewContentHTML = getAppPreviewContentHTML(app, M.baseW, M.baseH);

  const div = document.createElement('div');
  div.className = 'recent-app-card';
  div.dataset.appId = appId;
  div.dataset.idx = String(idx);
  div.dataset.pw = String(M.previewW);
  div.dataset.ph = String(M.previewH);
  div.style.width = `${M.previewW}px`;
  div.style.height = `${M.totalH}px`;
  // v7.67：动态居中锚点 —— CSS 硬编码 margin-left:-130px 是 260px 旧卡宽时代的一半宽，
  // 卡宽动态化（v7.47）后焦点卡整体偏左 45px（实测 390 宽下 x=65 而非 109.5），
  // 平铺模式下更把右侧邻卡的可见余量挤没了。内联覆写为 -previewW/2，任意卡宽真居中。
  div.style.marginLeft = `${-M.previewW / 2}px`;
  div.innerHTML = `
    <div class="recent-card-header">
      <div class="recent-card-icon">${iconHTML}</div>
      <span class="recent-card-title">${app.name}</span>
      <button class="recent-card-close" data-app-id="${appId}" title="关闭任务">
        ${VECTOR_ICONS.close}
      </button>
    </div>
    <div class="recent-card-preview">
      <div class="recent-viewport-scaler" style="width:${M.baseW}px;height:${M.baseH}px;transform:translate(-50%,-50%) scale(${M.scale.toFixed(4)});">
        ${previewContentHTML}
      </div>
    </div>
  `;
  return div;
}

/**
 * 构建分屏合并卡片组：按当前分屏轴还原真实布局，
 * 两个半屏各展示对应应用的对应区域（上/左露头部，下/右露尾部），
 * 轻点卡片组 = 恢复分屏；关闭按钮 = 整组销毁。
 */
function buildSplitGroupCard(entry, idx, M) {
  const appA = initialApps.find(a => a.id === entry.aId) || { id: entry.aId, name: entry.aId };
  const appB = initialApps.find(a => a.id === entry.bId) || { id: entry.bId, name: entry.bId };
  const iconA = appA.type ? createDynamicIconHTML(appA.type, false) : getAppIconSVG(appA.id);
  const iconB = appB.type ? createDynamicIconHTML(appB.type, false) : getAppIconSVG(appB.id);

  const gap = 6;
  const isX = entry.axis === 'x';
  // v7.47：预览几何重写 —— 旧实现 posA/posB 用 translate(±50%/±100%) 锚定半屏，
  // 但 translate 百分比按「未缩放的 base 盒」解析（如 1088×800），与 scale 叠加后
  // 内容被推到窗格可视区外，两个半屏全部隐形 → 合并卡纯白空白（issue #6 img6）。
  // 新方案：transform-origin 固定 0 0 + 像素偏移，缩放前后左上角钉死，数学精确：
  //   整屏应用按窗格短边 cover 缩放，A 窗格钉 (0,0) 露头部，B 窗格平移 (paneW-scaledW,
  //   paneH-scaledH) 露尾部 —— 与真实分屏的可见区域一一对应。
  const paneW = isX ? (M.previewW - gap) / 2 : M.previewW;
  const paneH = isX ? M.previewH : (M.previewH - gap) / 2;
  const coverScale = isX ? paneH / M.baseH : paneW / M.baseW;
  const scaledW = M.baseW * coverScale;
  const scaledH = M.baseH * coverScale;
  // A 窗格（左/上）：露应用头部；B 窗格（右/下）：露应用尾部
  const offAX = isX ? 0 : (paneW - scaledW) / 2;
  const offAY = isX ? (paneH - scaledH) / 2 : 0;
  const offBX = isX ? paneW - scaledW : (paneW - scaledW) / 2;
  const offBY = isX ? (paneH - scaledH) / 2 : paneH - scaledH;

  const paneHTML = (app, ox, oy) => `
    <div style="flex:1;position:relative;overflow:hidden;background:var(--md-surface,#121418);min-width:0;min-height:0;">
      <div class="recent-viewport-scaler" style="left:${ox.toFixed(2)}px;top:${oy.toFixed(2)}px;transform-origin:0 0;transform:scale(${coverScale.toFixed(4)});width:${M.baseW}px;height:${M.baseH}px;">
        ${getAppPreviewContentHTML(app, M.baseW, M.baseH)}
      </div>
    </div>`;

  const div = document.createElement('div');
  div.className = 'recent-app-card recent-split-card';
  div.dataset.appId = entry.key;
  div.dataset.splitApps = `${entry.aId}|${entry.bId}`;
  div.dataset.idx = String(idx);
  div.dataset.pw = String(M.previewW);
  div.dataset.ph = String(M.previewH);
  div.style.width = `${M.previewW}px`;
  div.style.height = `${M.totalH}px`;
  div.style.marginLeft = `${-M.previewW / 2}px`; // v7.67：动态居中锚点（同 buildAppCard）
  div.innerHTML = `
    <div class="recent-card-header">
      <div class="recent-card-icon" style="display:flex;align-items:center;">${iconA}</div>
      <div class="recent-card-icon" style="margin-left:-8px;box-shadow:0 0 0 2px var(--md-surface-container,rgba(24,30,36,0.98));">${iconB}</div>
      <span class="recent-card-title">${appA.name} + ${appB.name}</span>
      <button class="recent-card-close" title="关闭分屏组">
        ${VECTOR_ICONS.close}
      </button>
    </div>
    <div class="recent-card-preview" style="display:flex;flex-direction:${isX ? 'row' : 'column'};align-items:stretch;gap:${gap}px;">
      ${paneHTML(appA, offAX, offAY)}
      ${paneHTML(appB, offBX, offBY)}
    </div>
  `;
  return div;
}

/**
 * 核心数学引擎：根据连续浮点 scrollOffset 更新所有卡片的 3D 空间矩阵
 *
 * 闪屏修复（关键）：旧实现每帧无条件重写 filter / boxShadow / zIndex / opacity，
 * 其中 filter（blur↔none 翻转）与 boxShadow 是重绘属性，再叠加 CSS 里的
 * transition: filter/box-shadow —— 每帧重启过渡 + 每帧全卡重绘 = 滑动闪屏。
 * 现在改为「量化 + 差分写入」：只有值真正跨过档位才碰 DOM，
 * transform 是纯合成器属性保持每帧写（跟手），其余全部低频化。
 *
 * @param {number} offset - 当前滚动浮点坐标
 * @param {HTMLElement|null} forceCard - 需要无视 dismissing 标记强制写穿的卡（撤销删除恢复原位用）
 */

// 每卡样式差分缓存（WeakMap：卡片元素重建后缓存自动失效，无泄漏）
const cardStyleCache = new WeakMap();

/**
 * v7.67 统一布局引擎：carousel / classic / tablet 三种形态的卡片位姿单一真源。
 * 渲染（updateCardsTransform）、手势上滑恢复位姿、平板网格全部走这里 ——
 * 消除 delta*stepPx / CARD_STEP_PX / delta*215 三处各自为政的 magic number
 * （此前上滑移除时卡片横位用 215px 步长、渲染用 147px、拖拽灵敏度用 210px，
 * 三者不一致导致上滑瞬间卡片横跳 + 拖拽跟手比例失调）。
 *
 * @param {number} idx        卡片逻辑序号（DOM 枚举序 ≡ 逻辑序）
 * @param {number} offset     当前滚动浮点坐标（0 = 第 0 张居中）
 * @param {number} totalCount 卡片总数（平板网格行数自适应需要）
 * @param {object} M          getCardMetrics() 度量
 * @returns {{tx:number,ty:number,tz:number,scale:number,rotY:number,
 *          zIndex:number,opacity:string,pe:boolean,shadowTier:string,transform:string}}
 */
function layoutCardTransform(idx, offset, totalCount, M) {
  const delta = idx - offset;
  const absDelta = Math.abs(delta);

  // —— Android 12L+ 平板 Overview（AOSP Launcher3 RecentsView grid 同构）：
  //    焦点卡居右 + 历史卡「恒两排」网格居其左侧，整带垂直居中（v7.68 修「偏右上角」：
  //    v7.67 前台卡 ty:0 沿用 CSS top:10px 顶锚，deck 被拉高到视口 86% 后卡带顶到上部 ——
  //    AOSP 中网格带由顶部/底部 margin 内缩 = 视觉垂直居中，两排带与焦点卡同顶同底）。
  //    offset 在平板形态下恒 0（无横向翻页），前台卡按 idx===0 判定 ——
  //    关闭前台卡后 idx 重排，新 idx0 自然接位（与 AOSP 行为一致）。
  if (isTabletRecents()) {
    const winW = M.winW;
    const margin = Math.max(20, Math.round(winW * 0.025));
    const focusW = M.previewW;
    const focusH = M.totalH;
    const deckH = M.deckH || (M.totalH + 26);
    // 带中心 = deck 几何中心（deck 由容器 flex 居中，中心 ≈ 视口中线略上，
    // 底部给动作行留白 —— 与 AOSP grid 区 top/bottom margin 内缩的观感一致）
    const bandCenter = deckH / 2;
    // 前台大卡：右缘收 margin，尺寸 = 等比缩放卡片原尺寸（scale 1），垂直居中于带
    const focusCX = winW - margin - focusW / 2;
    if (idx === 0) {
      const ty = bandCenter - (10 + focusH / 2);
      return {
        tx: focusCX - winW / 2, ty, tz: 0, scale: 1, rotY: 0,
        zIndex: 100, opacity: '1', pe: true, shadowTier: 'focus',
        transform: `translate3d(${(focusCX - winW / 2).toFixed(1)}px, ${ty.toFixed(1)}px, 0px) scale(1)`,
      };
    }
    // 左侧网格区（AOSP updateGridProperties / calculateGridTaskSize 同构）：
    //   · 恒两排：AOSP rowHeight = (gridH - rowSpacing) / 2 —— 网格卡 = 整屏等比微缩，
    //     两排 + 行距恰 = 焦点卡高（本实现：cellScale = (focusH - gap) / (2 × focusH)），
    //     带顶/带底与焦点卡精确对齐；
    //   · 行分配贪心短排优先（等宽卡即上下交替：1→上排、2→下排、3→上排…）；
    //   · 行锚定：右端贴焦点卡（最新网格卡紧邻前台卡，move horizontally into
    //     empty space），向左生长；每排最多 ceil(nGrid/2) 张，宽度不足整带等比
    //     收缩（零滚动纪律：全部可见），收缩后仍以带中心垂直对称。
    const gridRight = focusCX - focusW / 2 - Math.max(16, Math.round(margin * 0.6));
    const gridW = Math.max(120, gridRight - margin);
    const nGrid = Math.max(0, totalCount - 1);
    const gap = 14;
    let cellScale = (focusH - gap) / (2 * focusH);
    const perRow = Math.max(1, Math.ceil(nGrid / 2));
    // 宽度不足时整带收缩（零滚动全可见）—— 注意 gap 不随 scale 缩放，
    // 必须解方程 s：perRow×s×focusW + (perRow-1)×gap = gridW，而不是等比乘 k
    const widthFitScale = (gridW - (perRow - 1) * gap) / (perRow * focusW);
    if (widthFitScale < cellScale) {
      cellScale = Math.max(0.2, widthFitScale);
    }
    const cellW = focusW * cellScale;
    const cellH = focusH * cellScale;
    const gi = idx - 1;
    const row = gi % 2 === 0 ? 0 : 1; // AOSP 贪心：上排先收（topRowWidth <= bottomRowWidth）
    const p = Math.floor(gi / 2);     // 行内序（0 = 最贴焦点卡右端）
    const cy = row === 0
      ? bandCenter - (cellH + gap) / 2
      : bandCenter + (cellH + gap) / 2;
    const cx = gridRight - p * (cellW + gap) - cellW / 2;
    const tx = cx - winW / 2;
    const ty = cy - (10 + M.totalH / 2);
    return {
      tx, ty, tz: 0, scale: cellScale, rotY: 0,
      zIndex: 90 - gi, opacity: '1', pe: true, shadowTier: 'near',
      transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px) scale(${cellScale.toFixed(3)})`,
    };
  }

  // —— classic 经典平铺（Android 5–9 同构）：纯水平平移，全尺寸全不透明 ——
  //    v7.67 步长 = 卡宽 + 16px 间隙：完整排列零重叠（0.86 堆叠步长是轮播专用，
  //    平铺沿用会让邻卡互相压边、远端卡完全溢出视口 = 只见一张卡）
  if (isClassicRecents()) {
    const x = delta * M.stepPx;
    return {
      tx: x, ty: 0, tz: 0, scale: 1, rotY: 0,
      zIndex: Math.round(100 - absDelta * 12), opacity: '1',
      pe: absDelta < 1.2,
      shadowTier: absDelta < 0.35 ? 'focus' : (absDelta < 1.2 ? 'near' : 'far'),
      transform: `translate3d(${x.toFixed(1)}px, 0px, 0px) scale(1)`,
    };
  }

  // —— carousel 堆叠轮播（默认）：x 位移 + scale/opacity 景深衰减（平面 rail）——
  // v8.94（#84 + #86-H1 + #85-F2 三题同收）3D 轮播平面化：旧位姿
  // rotateY(±12~28°) + translateZ(-|Δ|·40px) 依赖 deck preserve-3d 全卡共域
  // 3D 合成——①开合瞬间整带重光栅（#86 实测帧间隔 p95≈100ms ≈10fps，全项目
  // 唯一 10fps 操作面）；②preserve-3d 上下文 z-index 失效、命中按 3D 深度排序，
  // 侧卡前摆缘在实测 17px 重叠带内盖过焦点卡（点中央卡命中侧卡 = #84 验收
  // 报告）；③侧转形态背离 AOSP 12+ RecentsView 平面 rail（卡片恒正对镜头，
  // 景深由 scale/alpha/阴影承担）。平面化后 z-index 恢复权威（命中序≡视觉序），
  // transform 退化为纯 2D 合成器属性；卡位语义（步长/scale 衰减/opacity 衰减/
  // 阴影三档/pointerEvents 边界）零变化。
  const x = delta * M.stepPx;
  const scale = Math.max(0.74, 1 - 0.11 * absDelta);
  return {
    tx: x, ty: 0, tz: 0, scale, rotY: 0,
    zIndex: Math.round(100 - absDelta * 12),
    opacity: clamp(1 - 0.2 * absDelta, 0.38, 1.0).toFixed(2),
    pe: absDelta < 1.2,
    shadowTier: absDelta < 0.35 ? 'focus' : (absDelta < 1.2 ? 'near' : 'far'),
    transform: `translate3d(${x.toFixed(1)}px, 0px, 0px) scale(${scale.toFixed(3)})`,
  };
}

function updateCardsTransform(offset, forceCard = null, opts = null) {
  const cards = document.querySelectorAll('.recent-app-card');
  if (!cards.length) return;

  // paintMode='compositor'：拖拽/惯性飞行期只写合成器属性（transform/zIndex/opacity/命中域），
  // blur 与 boxShadow 两大重绘属性完全冻结 —— 滑动全程零重绘，松手吸附后一次性补写。
  const paintMode = (opts && opts.paintMode) || 'full';
  const M = getCardMetrics();
  const total = cards.length;

  cards.forEach((card, idx) => {
    let cache = cardStyleCache.get(card);
    if (!cache) {
      cache = { dismissing: false };
      cardStyleCache.set(card, cache);
    }

    if (card.classList.contains('card-dismissing')) {
      if (card !== forceCard) {
        // 飞出动画由自身内联 transform/opacity 接管，停止跟踪但保留标记，
        // 便于后续恢复原位时强制全量写回
        cache.dismissing = true;
        return;
      }
      // 强制写穿：清空缓存，本轮全量重写（撤销删除 → 卡片动画归位）
      cache = { dismissing: false };
      cardStyleCache.set(card, cache);
    } else if (cache.dismissing) {
      // 从飞出状态恢复：同样清空缓存全量写回
      cache = { dismissing: false };
      cardStyleCache.set(card, cache);
    }

    // v7.67：位姿由统一布局引擎给出（三形态单一真源）
    const L = layoutCardTransform(idx, offset, total, M);

    // 1. 位移 + 缩放 + 侧转 —— 合成器属性，每帧写
    if (cache.transform !== L.transform) {
      card.style.transform = L.transform;
      cache.transform = L.transform;
    }

    // 2. Z-Index 深度层级
    if (cache.zIndex !== L.zIndex) {
      card.style.zIndex = L.zIndex;
      cache.zIndex = L.zIndex;
    }

    // 3. 不透明度（classic/tablet 全程不透明；carousel 保留轻微远端衰减）
    if (cache.opacity !== L.opacity) {
      card.style.opacity = L.opacity;
      cache.opacity = L.opacity;
    }

    // 4. 景深虚化（v7.65 移除）—— 真实 Android 全程不对卡片本体做模糊：
    //    焦点卡、退场中的卡、邻位卡一律清晰（深度感由缩放/透明度/阴影承担）。
    //    保留 cache 键位仅为一次性清掉历史会话可能残留的内联 filter，之后零写入。
    if (cache.blur !== 0) {
      card.style.filter = 'none';
      cache.blur = 0;
    }

    // 5. 阴影与高光 —— 连续值离散为三档（焦点/邻近/远端），
    //    档位切换由 CSS box-shadow 过渡平滑衔接（CSS 侧保留 box-shadow transition）；
    //    拖拽飞行期同样冻结，吸附落定后一次性补写档位
    if (paintMode === 'full') {
      if (cache.shadowTier !== L.shadowTier) {
        card.style.boxShadow = L.shadowTier === 'focus'
          ? `0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1.5px var(--md-primary, #7DF8DB)`
          : `0 ${L.shadowTier === 'near' ? 18 : 14}px ${L.shadowTier === 'near' ? 48 : 36}px rgba(0, 0, 0, ${L.shadowTier === 'near' ? '0.42' : '0.22'})`;
        cache.shadowTier = L.shadowTier;
      }
    }

    // 6. 命中范围 —— 布尔差分（平板网格全卡可点）
    if (cache.pe !== L.pe) {
      card.style.pointerEvents = L.pe ? 'auto' : 'none';
      cache.pe = L.pe;
    }
  });
}

/** v7.35：卡片内联样式全量兜底复位 ——
 *  淡出路径（pair 卡点击/卡片启动/配对接管）直写 opacity/transform 绕过了
 *  cardStyleCache 脏检查，keyed 复用下卡片位置不变时永不重写 → 残留永久隐身
 *  （实测：pair 卡恢复后重开多任务，7/7 张卡片全部不可见）。
 *  开屏时统一清内联 + 失效缓存 + 全量重写一轮，任何残留确定性自愈。 */
function resetDeckCardStyles() {
  const cards = document.querySelectorAll('.recent-app-card');
  let hasRestorable = false;
  cards.forEach((c) => {
    if (c.classList.contains('card-dismissing')) return; // 飞出动画自管（cache.dismissing 机制接管恢复）
    c.style.transition = '';
    c.style.opacity = '';
    cardStyleCache.delete(c);
    hasRestorable = true;
  });
  if (hasRestorable) updateCardsTransform(scrollOffset); // 缓存全失效 → 逐卡全量重写
}

// pointermove 高频事件 → 每帧最多一次布局写入（120Hz 触屏设备工作量减半以上）
let pendingDeckRaf = 0;
let pendingDeckOffset = 0;
let pendingDeckDefer = false;

function scheduleDeckUpdate(offset, deferPaint = false) {
  pendingDeckOffset = offset;
  pendingDeckDefer = deferPaint;
  if (pendingDeckRaf) return;
  pendingDeckRaf = requestAnimationFrame(() => {
    pendingDeckRaf = 0;
    updateCardsTransform(pendingDeckOffset, null, { paintMode: pendingDeckDefer ? 'compositor' : 'full' });
  });
}

/** v8.94（#84）：deck pointerdown 命中纠偏 —— 「所见即所得」语义。
 * document.elementsFromPoint 返回序 = 绘制序（z-index 权威；平面 2D 合成下与
 * 视觉层序严格一致），取首个 recent-app-card 为命中卡；与 closest 直取结果
 * 不一致时以视觉层序为准（点重叠带 = 命中用户所见最上层卡 = 焦点卡）。
 * 点在卡间缝隙（栈内无卡）时回退 closest 原语义（null → 无卡选中）。
 * 每次 pointerdown 一次调用，点击频率下开销可忽略。 */
function resolveDeckHitCard(e) {
  const direct = e.target && e.target.closest ? e.target.closest('.recent-app-card') : null;
  if (typeof document.elementsFromPoint !== 'function') return direct;
  const stack = document.elementsFromPoint(e.clientX, e.clientY);
  for (let i = 0; i < stack.length; i++) {
    const el = stack[i];
    if (el.classList && el.classList.contains('recent-app-card')) return el;
  }
  return direct;
}

/** 绑定 Deck 区域的高性能多点触控与惯性滑动 */
function bindDeckGestureEvents() {
  const deck = document.getElementById('recentCardsDeck');
  if (!deck) return;

  deck.addEventListener('pointerdown', (e) => {
    if (recentAppsList.length === 0) return;
    if (e.target.closest('.recent-card-close')) return;

    if (animationRafId) {
      cancelAnimationFrame(animationRafId);
      animationRafId = null;
    }
    // v7.46：拖拽接管吸附弹簧 —— 卡片当前位姿即弹簧被中断的瞬时位姿，
    // 松手后从该位姿+新速度继续（零重启、零跳变）
    if (deckSettleTween) {
      deckSettleTween.cancel();
      deckSettleTween = null;
    }

    // v8.94（#84）：命中改「所见即所得」视觉层序判定（resolveDeckHitCard）——
    // 旧链 closest() 直取事件目标：preserve-3d 上下文按 3D 深度排序命中，侧卡
    // 前摆缘在重叠带内盖过焦点卡（点中央卡命中侧卡）；v7.35 兜底（elementsFromPoint
    // 仅在 closest 失效时启用）同样不纠偏。新判定按绘制序（z-index 权威）重排：
    // 首个卡片即「该点用户所见最上层卡」，v7.35 兜底语义并入栈首回退路径。
    dismissCardEl = resolveDeckHitCard(e);
    if (dismissCardEl) {
      const parsedIdx = parseInt(dismissCardEl.dataset.idx, 10);
      dismissCardIdx = Number.isFinite(parsedIdx) ? parsedIdx : -1;
    } else {
      dismissCardIdx = -1;
    }

    isDraggingDeck = true;
    isCardVerticalDismiss = false;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveTime = performance.now();
    velocityX = 0;
    velocityY = 0;
    dragStartScroll = scrollOffset;
    cardStartY = 0;

    // pointer 已释放（如浏览器接管触发 cancel）时 capture 会抛 NotFoundError，
    // 不捕获会中断后续拖拽状态初始化
    try { deck.setPointerCapture(e.pointerId); } catch (err) {}
  });

  deck.addEventListener('pointermove', (e) => {
    if (!isDraggingDeck) return;

    const now = performance.now();
    const dt = Math.max(1, now - lastMoveTime);
    velocityX = (e.clientX - lastX) / dt;   // px/ms
    velocityY = (e.clientY - lastY) / dt;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveTime = now;
    // v7.46：实时维护松指速度样本（px/s）—— 吸附弹簧初速来源
    flingVelocityPx = velocityX * 1000;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // 判断是卡片上滑移除 还是 整体横向流式切换（分屏组卡不可单卡上滑移除）
    if (!isCardVerticalDismiss && dismissCardEl && dy < -12 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      isCardVerticalDismiss = true;
    }

    if (isCardVerticalDismiss && dismissCardEl) {
      cardStartY = Math.min(0, dy);
      // v7.67：恢复位姿改走统一布局引擎（此前内联 delta*215 与渲染步长/拖拽灵敏度
      // 三者不一致，上滑瞬间卡片横向跳变）—— tx/tz/scale/rotateY 与静止态完全同源，
      // 只在 ty 上叠加拖拽位移，丝滑无缝。
      const Mv = getCardMetrics();
      const L = layoutCardTransform(dismissCardIdx, scrollOffset, recentAppsList.length, Mv);
      const rot = L.rotY ? ` rotateY(${L.rotY.toFixed(1)}deg)` : '';
      const progress = Math.min(1, Math.abs(cardStartY) / 300);
      const opacity = Math.max(0, 1 - progress * 0.8);

      dismissCardEl.style.transform = `translate3d(${L.tx.toFixed(1)}px, ${(L.ty + cardStartY).toFixed(1)}px, ${L.tz.toFixed(1)}px) scale(${L.scale.toFixed(3)})${rot}`;
      dismissCardEl.style.opacity = opacity.toFixed(2);
      return;
    }

    // 核心：无级流式横向拖拽 —— 手指移动多少，卡片就按比例精准移动多少
    // （写入走 rAF 调度：高频 pointer 事件每帧最多落一次 DOM；
    //   拖拽期 deferPaint=true → 只写合成器属性，blur/阴影吸附后补写）
    // v7.67：灵敏度 = 当前形态真实渲染步长（此前硬编码 CARD_STEP_PX=210 与渲染
    // 步长 147 不一致，手指走 210px 卡片只走 147px = 0.7 倍滞后感）；
    // 平板网格无横向翻页（历史卡行数自适应全部可见），offset 恒 0。
    const maxOffset = isTabletRecents() ? 0 : Math.max(0, recentAppsList.length - 1);
    const stepNow = Math.max(getCardMetrics().stepPx, 1);
    const rawOffset = dragStartScroll - (dx / stepNow);

    if (rawOffset < 0) {
      scrollOffset = rawOffset * 0.35;
    } else if (rawOffset > maxOffset) {
      scrollOffset = maxOffset + (rawOffset - maxOffset) * 0.35;
    } else {
      scrollOffset = rawOffset;
    }

    scheduleDeckUpdate(scrollOffset, true);
  });

  const handlePointerUp = (e) => {
    if (!isDraggingDeck) return;
    isDraggingDeck = false;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    // v7.67：maxOffset 收敛进惯性投影处（平板网格 maxOffset=0 语义收口）

    // 1. 处理单卡片上滑飞出清除
    if (isCardVerticalDismiss && dismissCardEl) {
      isCardVerticalDismiss = false;
      const shouldDismiss = cardStartY < -75 || velocityY < -0.32;

      if (shouldDismiss && dismissCardIdx !== -1) {
        vibrate(20);
        if (dismissCardEl.classList.contains('recent-split-card') && dismissCardEl.dataset.splitApps) {
          const [aId, bId] = dismissCardEl.dataset.splitApps.split('|');
          dismissSplitGroup(aId, bId);
        } else {
          const dismissedId = dismissCardEl.dataset.appId;
          flyOutCard(dismissCardEl, () => {
            destroyAppInstance(dismissedId);
            pruneDismissedCard(dismissedId);
          });
        }
        return;
      } else {
        // 恢复卡片原位（强制写穿被 dismissing 跳过的这张卡，动画归位）
        dismissCardEl.classList.add('card-dismissing');
        updateCardsTransform(scrollOffset, dismissCardEl);
        after(250, () => {
          if (dismissCardEl) dismissCardEl.classList.remove('card-dismissing');
        });
        return;
      }
    }

    // 2. 如果只是轻触点击某张卡片，从该卡片实际屏幕坐标直接展开启动应用（指哪打哪）
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dismissCardEl) {
      // —— 分屏合并卡片组：轻点 = 进入/恢复分屏（指哪打哪平滑展开）——
      if (dismissCardEl.classList.contains('recent-split-card')) {
        const parsedClicked = parseInt(dismissCardEl.dataset.idx, 10);
        const clickedIdx = Number.isFinite(parsedClicked) ? parsedClicked : Math.round(scrollOffset);
        const curFocusedIdx = Math.round(scrollOffset);
        if (clickedIdx === curFocusedIdx || isTabletRecents()) {
          // v7.67：平板网格点击历史卡直接启动（AOSP 大屏 Overview 同构，无需先聚焦）
          if (navigator.vibrate) navigator.vibrate(12);
          const splitCardRect = dismissCardEl.getBoundingClientRect();
          const splitApps = dismissCardEl.dataset.splitApps;
          const [aId, bId] = splitApps ? splitApps.split('|') : [];
          const splitInfo = (typeof window !== 'undefined' && window.__splitInfo) ? window.__splitInfo() : { active: false };

          // 平滑淡退其它卡片，隐藏源卡片无缝衔接分屏展开
          // v7.46：曲线令牌统一 + 速度倍率缩放
          dismissCardEl.style.opacity = '0';
          const otherCards = document.querySelectorAll(`.recent-app-card:not([data-app-id="${dismissCardEl.dataset.appId}"])`);
          otherCards.forEach(c => {
            c.style.transition = `opacity ${dur(220)}ms ${cssEase('emphasized')}, transform ${dur(220)}ms ${cssEase('emphasized')}`;
            c.style.opacity = '0';
            c.style.transform += ' scale(0.92)';
          });

          if (splitInfo.active && ((splitInfo.appAId === aId && splitInfo.appBId === bId) || (splitInfo.appAId === bId && splitInfo.appBId === aId))) {
            closeRecentApps(); // 恢复当前正挂起的分屏
          } else {
            // 从后台卡片位置直接平滑启动进入该分屏组！
            import('./split-screen.js').then((m) => {
              let savedRatio = 0.5;
              try {
                const raw = JSON.parse(localStorage.getItem('aosp-desktop:split-groups') || '[]');
                const found = raw.find(g => (g.aId === aId && g.bId === bId) || (g.aId === bId && g.bId === aId));
                if (found && typeof found.ratio === 'number') savedRatio = found.ratio;
              } catch (e) {}
              m.enterSplit({
                appAId: aId,
                appBId: bId,
                rectA: splitCardRect,
                rectB: splitCardRect,
                ratio: savedRatio,
                replaceActive: true, // v7.35：顶替在场/挂起会话（旧对静默组合保存）
              });
              after(280, () => {
                closeRecentApps();
                dismissCardEl.style.opacity = '1';
              });
            }).catch(() => {
              closeRecentApps();
              dismissCardEl.style.opacity = '1';
            });
          }
        } else {
          targetScrollOffset = clickedIdx;
          animateScrollToTarget();
        }
        return;
      }

      const clickedIdx = parseInt(dismissCardEl.dataset.idx, 10);
      const curFocusedIdx = Math.round(scrollOffset);

      // 分屏配对模式：卡片点选用作选择第二个分屏应用（而非启动应用）
      const pickingOverlay = document.getElementById('recentAppsOverlay');
      if (pickingOverlay && pickingOverlay.classList.contains('split-picking')) {
        const pickAppId = dismissCardEl.dataset.appId;
        import('./split-screen.js').then((m) => {
          const payload = m.handleCardPick(pickAppId, dismissCardEl);
          pickingOverlay.classList.remove('split-picking');
          if (payload) {
            // 平滑接管：隐藏底层源卡片，由分屏窗格以完全相同尺寸位置无缝接管，杜绝双层残影
            const cardA = document.querySelector(`.recent-app-card[data-app-id="${payload.appAId}"]`);
            if (cardA) cardA.style.opacity = '0';
            if (dismissCardEl) dismissCardEl.style.opacity = '0';
            closeRecentApps();
            m.enterSplit(payload);
          } else {
            closeRecentApps();
          }
        }).catch(() => {});
        return;
      }

      if (clickedIdx === curFocusedIdx || isTabletRecents()) {
        // v7.67：平板网格点击任意卡直接展开启动（指哪打哪，无需先聚焦）
        const appId = dismissCardEl.dataset.appId;
        launchAppDirectFromCard(appId, dismissCardEl);
        return;
      } else {
        // 点击两侧卡片 -> 平滑对齐到该卡片
        targetScrollOffset = clickedIdx;
        animateScrollToTarget();
        return;
      }
    }

    // 3. 动力学惯性滚动 (Inertia Momentum) 与平滑吸附到最近卡片
    // v7.67：投影换算同步改用真实渲染步长（与拖拽/渲染同源）
    const stepUp = Math.max(getCardMetrics().stepPx, 1);
    const projectedOffset = scrollOffset - (velocityX * 0.0018 * stepUp);
    targetScrollOffset = Math.round(clamp(projectedOffset, 0, Math.max(0, recentAppsList.length - 1)));
    animateScrollToTarget();
  };

  deck.addEventListener('pointerup', handlePointerUp);
  deck.addEventListener('pointercancel', handlePointerUp);
}

/**
 * v7.46：RK4 弹簧吸附（替代 quartic 定时补间）——
 * 旧实现把甩动速度只用于投影选目标，随后从静止以 `1-(1-p)^4` 重启：
 * 松手瞬间速度断层（先快后突然变慢的「二次加速」感）。
 * 新实现：速度接力 —— 甩出的 px/s 换算为卡片/秒注入弹簧初速，
 * 卡片沿真实物理曲线滑向焦点；中途点击另一张卡 = 保速度重定向。
 */
function animateScrollToTarget(onComplete = null) {
  if (deckSettleTween) deckSettleTween.cancel();

  const from = scrollOffset;
  const to = targetScrollOffset;
  // v7.67：初速换算同步改用真实渲染步长（与拖拽/投影同源，甩动手感全链一致）
  const vCards = clamp(flingVelocityPx / Math.max(getCardMetrics().stepPx, 1), -8, 8);
  flingVelocityPx = 0; // 消费一次即清零（点击聚焦/入场路径速度为 0 = 纯弹簧落位）

  deckSettleTween = tweenValue({
    from,
    to,
    velocity: vCards,
    params: scaleAnimSpeed(makeSpringParams(0.3, 0.92, 1)),
    onUpdate: (v) => {
      scrollOffset = v;
      // 惯性飞行期同样只写合成器属性（零重绘），落定后一次性补写 blur/阴影档位
      updateCardsTransform(v, null, { paintMode: 'compositor' });
    },
    onComplete: () => {
      scrollOffset = to;
      updateCardsTransform(to); // 全量补写：景深/阴影档位在落定帧一次到位
      deckSettleTween = null;
      if (onComplete) onComplete();
    },
  });
}

/**
 * 从多任务后台点击卡片全屏几何直接展开启动应用 (Point-to-Point Card Launching)
 * 精确以当前 3D 卡片的真实屏幕矩形位置为起点展开为全屏应用！
 */
function launchAppDirectFromCard(appId, cardEl) {
  const appIdx = initialApps.findIndex(a => a.id === appId);
  if (appIdx === -1) return;

  // v7.63：显式启动即消费挂起标记（防止落定后的 closeRecentApps 重入结算再启动一次）
  recentsSuspendedFromApp = null;

  // 分屏会话在场（挂起中）：启动其它应用会替换分屏 —— 组合保存（配对不丢）
  if (getSplitInfo().active) combineSplitSilently();

  // 1. 获取卡片当前在视口中的绝对几何尺寸与中心坐标
  // fix(v7.42)：改用「预览区」矩形（宽高比 ≡ 屏幕，与缩入卡片的目标几何同源）——
  // 整卡矩形含 44px 头部，以它为展开起点，窗口起始位姿与可见快照偏差 22px，
  // 展开瞬间内容跳动。预览区矩形 = 快照所在像素域，展开零起点跳变。
  const previewEl = cardEl.querySelector('.recent-card-preview');
  const cardRect = previewEl ? previewEl.getBoundingClientRect() : cardEl.getBoundingClientRect();

  // 2. 隐藏当前卡片自身，其它卡片与操作栏平滑淡出退散
  // v7.46：曲线令牌统一（retire ease 家族）+ 速度倍率缩放
  cardEl.style.opacity = '0';
  const otherCards = document.querySelectorAll(`.recent-app-card:not([data-app-id="${appId}"])`);
  otherCards.forEach(c => {
    c.style.transition = `opacity ${dur(240)}ms ${cssEase('emphasized')}, transform ${dur(240)}ms ${cssEase('emphasized')}`;
    c.style.opacity = '0';
    c.style.transform += ' scale(0.92)';
  });
  const actionsRow = document.getElementById('recentActionsRow');
  if (actionsRow) {
    actionsRow.style.transition = `opacity ${dur(180)}ms ${cssEase('emphasized')}, transform ${dur(180)}ms ${cssEase('emphasized')}`;
    actionsRow.style.opacity = '0';
    actionsRow.style.transform = 'translateY(16px)';
  }

  if (navigator.vibrate) navigator.vibrate(15);

  // 3. 立即从卡片矩形平滑展开主窗口（不提前强制关闭 recents 浮层）
  // v7.53：skipSplitRestore —— 多任务单卡直开是显式全屏意图，即使该应用
  // 属于某保存组合/隐藏会话也不走组合恢复（与桌面图标语义区分）
  openApp(appIdx, null, cardRect, { skipCloseRecents: true, skipSplitRestore: true });

  // v7.65：展开期把整个舞台抬到 recents overlay (z 750) 之上 ——
  // 旧实现只抬窗口自身 z=760，但 .stage 有 isolation:isolate（z 500）层叠上下文，
  // 窗口越不出舞台：展开中的窗口全程被 overlay 的 backdrop-filter: blur(36px)
  // 模糊采样（真实 Android 展开动画全程清晰，只模糊背景）。overlay 淡出完成后回落。
  const stageForLaunch = document.getElementById('stage');
  if (stageForLaunch) stageForLaunch.style.zIndex = '760';
  const winEl = document.getElementById('appWindow');
  if (winEl) winEl.style.zIndex = '760';
  const mainShadow = document.getElementById('windowShadowLayer');
  if (mainShadow) mainShadow.style.zIndex = '759';

  // 4. 动画接管落地后淡出收起后台 overlay
  after(260, () => {
    closeRecentApps();
    cardEl.style.opacity = '1';
    if (actionsRow) {
      actionsRow.style.transition = '';
      actionsRow.style.opacity = '';
      actionsRow.style.transform = '';
    }
    // overlay 淡出（0.35s）完成后舞台回落常态 z（500）—— 期间窗口已在全屏展开途中，
    // 提前回落会让淡出尾段的 overlay 再次盖住窗口采样模糊
    after(520, () => {
      const st = document.getElementById('stage');
      if (st) st.style.zIndex = '';
    });
  });
}

/** 卡片飞出动画 + 延迟销毁（单卡上滑/操作磁贴/分屏组共用的收尾动作；v7.46 延时随速度倍率缩放） */
function flyOutCard(cardEl, onRemove, delayMs = 220) {
  if (cardEl) {
    cardEl.classList.add('card-dismissing');
    cardEl.style.transform = 'translate3d(0, -135%, 0) scale(0.68)';
    cardEl.style.opacity = '0';
  }
  after(delayMs, onRemove);
}

/** 卡片移除后就地重排索引并吸附焦点（与全量重建绝缘，防预览白闪） */
function settleDeckAfterPrune() {
  if (recentAppsList.length === 0) {
    renderRecentCards();
    return;
  }
  const deck = document.getElementById('recentCardsDeck');
  deck?.querySelectorAll('.recent-app-card').forEach((card, idx) => {
    card.dataset.idx = String(idx);
  });
  scrollOffset = isTabletRecents() ? 0 : clamp(scrollOffset, 0, Math.max(0, recentAppsList.length - 1));
  targetScrollOffset = Math.round(scrollOffset);
  updateCardsTransform(scrollOffset);
  animateScrollToTarget();
}

/**
 * 单卡移除后就地修剪：只从 DOM 摘除已飞出的那张卡并重排索引，
 * 绝不 innerHTML 全量重建 —— 重建会把所有预览 iframe 一并销毁再重建，
 * 造成整屏预览白闪（旧版闪屏次要根因）。列表清空时才走全量渲染。
 */
function pruneDismissedCard(appId) {
  recentAppsList = recentAppsList.filter(id => id !== appId);
  const deck = document.getElementById('recentCardsDeck');
  if (!deck) return;

  const cardEl = deck.querySelector(`.recent-app-card[data-app-id="${appId}"]`);
  if (cardEl) cardEl.remove();

  settleDeckAfterPrune();
}

/** 根据应用 ID 移除单张卡片 */
function dismissSingleCardByAppId(appId) {
  const cardEl = document.querySelector(`.recent-app-card[data-app-id="${appId}"]`);
  vibrate(20);
  flyOutCard(cardEl, () => {
    destroyAppInstance(appId);
    pruneDismissedCard(appId);
  });
}

/**
 * 移除分屏合并卡片组：整组飞出后同时退出分屏会话并销毁两应用实例，
 * 随后就地修剪卡片列表（与 pruneDismissedCard 同哲学，绝不全量重建）。
 */
function dismissSplitGroup(aId, bId) {
  const key = `split:${aId}|${bId}`;
  const cardEl = document.querySelector(`.recent-app-card[data-app-id="${key}"]`);
  vibrate(20);
  flyOutCard(cardEl, () => {
    // 退出分屏会话（若挂起中则隐式销毁；会话已退出则安全空操作）
    exitSplitSilently();
    // v7.53：隐藏会话（组合退场保活）一并销毁 —— 用户明确销毁组合卡
    try { window.__splitDestroyParked && window.__splitDestroyParked(); } catch (e) {}
    destroyAppInstance(aId);
    destroyAppInstance(bId);

    // 从分屏持久化存储中移除该组合
    import('./split-groups.js').then((m) => {
      const pair = [aId, bId].sort().join('|');
      m.removeSplitGroup(pair);
    }).catch(() => {});

    recentAppsList = recentAppsList.filter((id) => id !== aId && id !== bId);
    if (cardEl && cardEl.parentNode) cardEl.remove();
    settleDeckAfterPrune();
  });
}

/**
 * 打开多任务后台（v7.9-B：有前台应用时走连续缩放入场，取代旧两段式）
 *
 * 旧实现：closeApp(0,-400,-2) genie 收场回图标 + deck 独立淡入 —— 窗口消失与后台
 * 出现两个割裂瞬间（用户实测反馈“应是当前窗口平滑缩放到后台卡片尺寸”）。
 * 新路径：先激活 deck 并在最终位态量取目标卡片矩形，再以 opts.shrinkTo 关闭 ——
 * 窗口全程连续缩放、精确落进卡片，与卡片静态预览交叉衔接；同时窗口临时抬到
 * deck 背景（z 750）之上（z 760），缩放全程清晰可见。
 */
export function openRecentApps(fromAppId = null, gestureVel = null) {
  // #98 屏幕固定：pinned 态多任务入口拦截（AOSP Overview 无效 + escape toast，1s 节流）
  if (pinCtl.intercept('recents') === 'blocked') { escapeToastOnce(); return; }
  const overlay = document.getElementById('recentAppsOverlay');
  if (!overlay) return;

  const splitActive = getSplitInfo().active;
  const fromId = fromAppId || (state.isOpen && state.currentApp ? state.currentApp.id : null);
  // fix(v7.42)：窗口在屏守卫 —— 重复触发开后台（快速连点按钮）时窗口可能已缩入
  // 卡片挂起（flyAppToCard 落定已摘 .open，isOpen 仍为 true）：此时再飞只会隐形
  // 重播 440ms。仅在窗口真实在屏时才走连续缩放/关闭分支，否则仅呈现 deck。
  const appWinEl = document.getElementById('appWindow');
  const windowOnScreen = !!(appWinEl && appWinEl.classList.contains('open'));
  const zoomToCard = windowOnScreen && state.isOpen && !splitActive && !!fromId;

  // 若传入了当前应用，将其设为正中央卡片
  if (fromId) {
    recordAppOpened(fromId);
  }
  scrollOffset = 0;
  targetScrollOffset = 0;

  renderRecentCards();
  applyDeckStyleClass(); // v7.65：经典平铺/3D 轮播 deck 类同步（偏好变更监听兜底）
  resetDeckCardStyles(); // v7.35：淡出残留确定性自愈（入场动画之前完成复位）

  // Phase 1: 激活 overlay 背景与景深（连续缩放路径需先在最终位态量取卡片矩形）
  overlay.classList.add('active');
  // v8.95（#86-H2）：bf 落定态调度 —— 开合飞行期 overlay bf=none（全屏 blur(36px)
  // 逐帧重滤波是帧预算主体，隔离实验 f95 50.0→16.8ms）；入场收束后加 .settled
  // 恢复 frost（CSS 0.18s 渐显，静止期 backdrop 恒定零逐帧成本）。
  // 重入安全：先清旧定时器；关场即时摘除（closeRecentApps）。
  if (recentsSettledTimer) clearTimeout(recentsSettledTimer);
  recentsSettledTimer = setTimeout(() => {
    recentsSettledTimer = 0;
    const ov = document.getElementById('recentAppsOverlay');
    if (ov && ov.classList.contains('active')) ov.classList.add('settled');
  }, 420);

  // 分屏会话在场：同步挂起分屏浮层（会话无损保留），后台以合并卡片组呈现
  // v7.33：挂起动画指哪打哪 —— 实况分屏连续缩进合并卡片组矩形（零硬切）
  if (getSplitInfo().active && window.__splitSuspend) {
    const splitCard = document.querySelector('.recent-app-card.recent-split-card');
    if (splitCard) splitCard.style.opacity = '0';
    window.__splitSuspend(splitCard ? splitCard.getBoundingClientRect() : null, () => {
      if (splitCard) splitCard.style.opacity = '1';
    });
  }

  // v7.9-B 量取目标卡片矩形；v7.23 真连续缩放：
  //   目标卡片自始至终保持可见 —— 纯缩放插值的每个中间态都完整包含卡片矩形，
  //   不透明窗口全程遮挡卡片、settle 瞬时交接（零交叉淡入、零重影）。
  //   旧实现「窗口尾段渐隐 ↔ 卡片 280ms 后才淡入」会在中途透出暗色 deck 背景，
  //   正是「中间断裂」的来源；cardZoom 通道（app-window render）已同步关闭渐隐。
  // fix(v7.42)：瞄准「预览区」而非整卡矩形 —— 窗口是屏幕等比（高 = previewH），
  //   整卡矩形含 44px 头部，居中落位后与预览区存在 22px 垂直偏差，交接瞬刻
  //   内容可见跳动。预览区宽高比 ≡ 屏幕（previewW = previewH·winW/winH），
  //   瞄准此处落位 → 窗口与卡片快照像素级对齐，交接零跳变。
  let shrinkRect = null;
  let targetHeader = null;
  const targetCard = zoomToCard ? document.querySelector(`.recent-app-card[data-app-id="${fromId}"]`) : null;
  if (targetCard) {
    const previewEl = targetCard.querySelector('.recent-card-preview');
    const r = previewEl ? previewEl.getBoundingClientRect() : targetCard.getBoundingClientRect();
    if (r.width > 80 && r.height > 80) shrinkRect = r;
    targetHeader = targetCard.querySelector('.recent-card-header');
  }

  // v7.46：邻卡浮现编排函数 —— 由 flyAppToCard 的物理逼近锚点（onApproach）触发，
  // 替代 v7.42 的 setTimeout(160) 时钟对齐：窗口真实飞到「剩余 42% 距离」
  // 才开始错峰入场，物理与编排同相位，落定迟早不再影响连贯感。
  let otherCards = [];
  const startNeighborWaves = () => {
    otherCards.forEach((c) => {
      const parsedIdx = parseInt(c.dataset.idx, 10) || 0;
      const delay = Math.min(parsedIdx * 45, 180);
      c.style.transition = `transform ${dur(380)}ms ${cssEase('emphasized')} ${dur(delay)}ms, opacity ${dur(300)}ms ${cssEase('emphasized')} ${dur(delay)}ms`;
      c.style.opacity = '1';
      c.style.transform = c.dataset.restingTransform || '';
      after(420 + delay, () => {
        c.style.transition = '';
        delete c.dataset.restingTransform;
      });
    });
    // 操作胶囊同步入场（旧 setTimeout(300) → 同一物理锚点 + 内部短延时）
    if (actionsRow) {
      after(140, () => {
        actionsRow.style.transition = `opacity ${dur(240)}ms ${cssEase('emphasized')}, transform ${dur(240)}ms ${cssEase('emphasized')}`;
        actionsRow.style.opacity = '1';
        actionsRow.style.transform = 'translateY(0)';
        after(260, () => { actionsRow.style.transition = ''; });
      });
    }
  };

  if (zoomToCard) {
    // 隐藏背景卡片初态，准备由近及远、自后向前的连续流动登场
    // （otherCards 提升到函数作用域：startNeighborWaves 物理锚点回调需要访问）
    otherCards = Array.from(document.querySelectorAll('.recent-app-card')).filter(c => c !== targetCard);
    otherCards.forEach((c) => {
      c.dataset.restingTransform = c.style.transform || '';
      c.style.transition = 'none';
      c.style.opacity = '0';
      c.style.transform = (c.dataset.restingTransform || '') + ' translate3d(0, 44px, -140px) scale(0.82)';
    });

    // 关键：隐藏目标卡片，由窗口以单一物理连续变换平滑缩入该位置后再瞬间接管（杜绝任何双层/跳变断裂）
    if (targetCard) targetCard.style.opacity = '0';
    // 头部由落定帧单独渐入（预览区与窗口几何严丝合缝，头部是额外 UI，瞬现会读作弹跳）
    if (targetHeader) {
      targetHeader.style.transition = 'none';
      targetHeader.style.opacity = '0';
    }

    if (shrinkRect) {
      // v7.63：记录挂起来源 —— 关场结算（回原应用 / 回桌面）的判定依据
      recentsSuspendedFromApp = fromId || null;
      // v7.46：弹簧飞行 + 速度继承 + 物理编排锚点 ——
      // gestureVel（松指真实速度）注入飞行初速：全屏被「掷入」卡片；
      // 邻卡/操作栏由 onApproach 触发；头部渐入落在物理落定帧（onDone）。
      flyAppToCard(shrinkRect, () => {
        if (targetCard) targetCard.style.opacity = '1';
        if (targetHeader) {
          after(40, () => {
            targetHeader.style.transition = `opacity ${dur(160)}ms ${cssEase('emphasized')}`;
            targetHeader.style.opacity = '1';
            after(200, () => {
              targetHeader.style.transition = '';
              targetHeader.style.opacity = '';
            });
          });
        }
      }, {
        velocity: gestureVel,
        onApproach: startNeighborWaves,
      });
    } else {
      closeApp(0, 0, -0.55);
    }
  } else if (windowOnScreen && state.isOpen) {
    closeApp(0, -420, -0.9);
  }
  // else：窗口已挂起在卡片中（重复开后台）—— 仅呈现 deck，不重播窗口动画

  // Phase 2: Deck 进场浮升微动画（连续缩放路径跳过：窗口飞入即入场动感；
  // v8.94 平面 rail 后 deck 无 perspective 消费，z 分量被合成器忽略 = 纯 2D
  // 位移投影，串形保留避免触碰入场档位断言）
  // v7.46：曲线收敛到 gentle 令牌 + 速度倍率缩放（retire 0.2,0.95,0.25,1.02 家族）
  const deck = document.getElementById('recentCardsDeck');
  if (deck && !zoomToCard) {
    deck.style.opacity = '0';
    deck.style.transform = 'translate3d(0, 30px, -120px) scale(0.92)';
    requestAnimationFrame(() => {
      deck.style.transition = `transform ${dur(320)}ms ${cssEase('gentle')}, opacity ${dur(250)}ms ${cssEase('emphasized')}`;
      deck.style.opacity = '1';
      deck.style.transform = 'translate3d(0, 0, 0) scale(1)';
      after(340, () => {
        deck.style.transition = '';
        // v7.35：入场落定即清内联变换（「动画落定清内联」纪律）——v8.94 平面化
        // 后命中序≡视觉序（z-index 权威），残留恒等 transform 不再有 3D 命中
        // 风险，清内联仍保证后续指针命中的 DOM 结构纯净
        deck.style.transform = '';
        deck.style.opacity = '';
      });
    });
  }

  // Phase 3 操作胶囊（v7.46）：连续缩放路径已由 startNeighborWaves 的物理锚点接管，
  // 仅非缩放路径（deck 直开）在此处错峰淡入
  const actionsRow = document.getElementById('recentActionsRow');
  if (actionsRow && !zoomToCard) {
    actionsRow.style.opacity = '0';
    actionsRow.style.transform = 'translateY(16px)';
    after(180, () => {
      actionsRow.style.transition = `opacity ${dur(240)}ms ${cssEase('emphasized')}, transform ${dur(240)}ms ${cssEase('emphasized')}`;
      actionsRow.style.opacity = '1';
      actionsRow.style.transform = 'translateY(0)';
      after(260, () => {
        actionsRow.style.transition = '';
      });
    });
  }

  // 入场 3D 惯性吸附
  animateScrollToTarget();
  if (navigator.vibrate) navigator.vibrate([15, 35]);
}

/** 关闭多任务后台
 * @param {{ resumeSuspended?: boolean }} [opts] - v7.63：false = Home 语义（回桌面，
 *                 实例留在后台列表）；默认 true = 返回语义（回到挂起的原应用）。
 */
export function closeRecentApps(opts = null) {
  const overlay = document.getElementById('recentAppsOverlay');
  if (overlay) {
    overlay.classList.remove('active');
    // v8.95（#86-H2）：关场即时摘除落定态 —— bf 随收场 0.18s 渐出（与 opacity 收场同步）
    overlay.classList.remove('settled');
    if (recentsSettledTimer) { clearTimeout(recentsSettledTimer); recentsSettledTimer = 0; }
    // 同步复位分屏配对模式（若处于配对中）
    if (overlay.classList.contains('split-picking')) {
      overlay.classList.remove('split-picking');
      import('./split-screen.js').then((m) => m.cancelPickMode()).catch(() => {});
    }
  }
  // 恢复挂起的分屏会话（若有 —— 轻点合并卡片组/空白关闭后分屏浮出）
  // v7.33：从合并卡片组矩形弹簧飞回全屏（与挂起缩进互逆，零跳变）
  if (window.__splitResume) {
    const splitCard = document.querySelector('.recent-app-card.recent-split-card');
    window.__splitResume(splitCard ? splitCard.getBoundingClientRect() : null);
  }
  if (animationRafId) {
    cancelAnimationFrame(animationRafId);
    animationRafId = null;
  }
  if (pendingDeckRaf) {
    cancelAnimationFrame(pendingDeckRaf);
    pendingDeckRaf = 0;
  }
  // v7.46：关闭后台同时回收吸附弹簧（浮层已卸载，弹簧 onUpdate 不再写表面）
  if (deckSettleTween) {
    deckSettleTween.cancel();
    deckSettleTween = null;
  }
  flingVelocityPx = 0;

  // v7.63（issue #8 复发根修）：关场一致性结算 —— 三分支幂等，详见 settleAfterRecentsClose
  settleAfterRecentsClose(opts);
}

/**
 * v7.63 recents 关场结算（issue #8 shot2 残留帧根治）：
 *  ① 挂起窗口在场 + 返回语义 → 复用「轻点焦点卡片」同款链路从卡片矩形原位展开回原应用
 *     （Android 语义：后台点空白/返回 = 回到原应用）；卡片已被划掉 → 复位桌面残留。
 *  ② 挂起窗口在场 + Home 语义 → 复位桌面 + 摘挂起态（实例保留在后台列表）。
 *  ③ 其余（从桌面进后台等）→ 幂等复位任何不可见残留（与 restoreDesktopAfterBatchClear 同源）。
 */
function settleAfterRecentsClose(opts) {
  const resumeSuspended = !(opts && opts.resumeSuspended === false);
  const appWin = document.getElementById('appWindow');
  // 挂起判定：标记在场 + isOpen 仍真 + 窗口并未真实全屏在屏
  //（flyAppToCard 落定后 .open 已摘；弹簧未落定的中间态 .open 可能仍在但高度 < 视口 —— A2 实测）
  const looksFullscreen = !!(appWin && appWin.classList.contains('open') &&
    appWin.getBoundingClientRect().height >= window.innerHeight * 0.98);
  const windowSuspended = !!recentsSuspendedFromApp && !!state.isOpen && !state.isClosing && !looksFullscreen;

  if (windowSuspended) {
    const appId = recentsSuspendedFromApp;
    recentsSuspendedFromApp = null; // 消费即清（重入/二次关场安全）
    if (resumeSuspended) {
      const card = document.querySelector(`.recent-app-card[data-app-id="${appId}"]`);
      if (card && !card.classList.contains('card-dismissing') &&
          initialApps.findIndex((a) => a.id === appId) !== -1) {
        launchAppDirectFromCard(appId, card); // 回到原应用（展开链路自带 overlay 延迟收场）
        return;
      }
    }
    // Home 语义 / 卡片已不在：复位桌面 + 摘挂起态（restoreDesktopAfterBatchClear 全幂等）
    try { restoreDesktopAfterBatchClear(); } catch (e) {}
    return;
  }
  recentsSuspendedFromApp = null;

  // ③ 兕底（幂等）：无挂起窗口时复位任何不可见残留（防御未来新关场路径）
  if (!state.isOpen && !state.isClosing) {
    const desk = document.getElementById('desktop');
    const residue = (desk && ((desk.style.transform && desk.style.transform !== '') ||
                              (desk.style.filter && desk.style.filter !== ''))) ||
      document.querySelector('.launch-hidden');
    if (residue) {
      try { restoreDesktopAfterBatchClear(); } catch (e) {}
    }
  }
}

// ==================== v9.94 #196 截屏 Shelf 全生命周期 + 录屏准出状态机（SystemUI 双域接线） ====================
//
// AOSP 同构（aosp-mirror/platform_frameworks_base @ main，#196 议题正文实拉）：
//   · ScreenshotController.kt：白闪入场 → 快门音（startAnimation 调用点，动画即响）→
//     角标 6s 驻留 → 触摸重置（SCREENSHOT_REENTERED）/ 左滑删除 / 上滑分享 / 超时退场
//     （SCREENSHOT_INTERACTION_TIMEOUT）
//   · RecordingController.startCountdown：3-2-1 每秒一拍（DELAY_MS=3000/INTERVAL_MS=1000），
//     期间可取消（取消不产生片段文件）；音频四源原序 {NONE,INTERNAL,MIC,MIC_AND_INTERNAL}
//
// 落地裁决（在录）：①浏览器全屏 DOM 栅格化受跨域 iframe 画布污染限制、getDisplayMedia
// 需系统级权限链——光栅真源另案，缩略图以最近任务顶部卡应用图标+名占位（Shelf 生命周期
// 与手势语义全量接线）；②saveScreenshotAndToast 调用点暂不发声（md3 同步截取无落盘延迟，
// 双声连响重叠刺耳；isScreenshotSoundAt 白名单在测，光栅源接入后启用双调用点）；③录屏
// MediaRecorder 光栅管线与 DOM 对话框另案（入口随 #34 QS 磁贴编辑器同期），本版状态机经
// window.__screenRecord 桥全量可达——headless 可测，验收「取消不产生片段」以
// controller.cancelled 语义承载；分享链路真实消费 #200 share-sheet（__shareSheet.open）。

let shelfCtl = null;      // createScreenshotShelf 实例（单角标）
let shelfTimer = 0;       // 6s 驻留定时器（touch 重置即重排）
let pendingShot = null;   // #94 二期：当前截图（光栅 dataURL + 保存态）——超时落盘/编辑/分享共享
let lastSavedPath = null; // 最近一次落盘路径（调试桥/e2e 断言锚）
let recordCtl = null;     // createRecordingController 实例
let recordTickTimer = 0;  // 录屏倒计时每秒步进

/** 白闪层（startAnimation 全屏白闪，0.22s 单次） */
function ensureShelfFlash() {
  let el = document.getElementById('screenshotFlash');
  if (!el) {
    el = document.createElement('div');
    el.id = 'screenshotFlash';
    el.className = 'screenshot-flash';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  }
  el.classList.remove('on');
  void el.offsetWidth; // 重启动画
  el.classList.add('on');
  setTimeout(() => { try { el.classList.remove('on'); } catch (e) {} }, 240);
  return el;
}

/** 角标宿主（右下驻留；含缩略图占位/应用名/分享·删除动作/触摸重置） */
function ensureShelfEl() {
  let el = document.getElementById('screenshotShelf');
  if (!el) {
    el = document.createElement('div');
    el.id = 'screenshotShelf';
    el.className = 'screenshot-shelf';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-label', '截屏缩略图');
    el.innerHTML =
      `<div class="ss-thumb" aria-hidden="true"></div>`
      + `<div class="ss-meta">`
      + `<span class="ss-app"></span>`
      + `<div class="ss-actions">`
      + `<button class="ss-btn" data-act="share" aria-label="分享截屏" title="分享"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg></button>`
      + `<button class="ss-btn" data-act="delete" aria-label="删除截屏" title="删除"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
      + `</div></div>`;
    // 触摸重置（SCREENSHOT_REENTERED：触摸角标重置退场计时）
    el.addEventListener('pointerdown', () => {
      if (!shelfCtl) return;
      if (shelfCtl.touch() === SCREENSHOT_EVENT.SCREENSHOT_REENTERED) restartShelfTimer();
    });
    el.querySelector('[data-act="delete"]').addEventListener('click', (ev) => { ev.stopPropagation(); shelfDismiss(SHELF_SWIPE.DELETE); });
    el.querySelector('[data-act="share"]').addEventListener('click', (ev) => { ev.stopPropagation(); shelfDismiss(SHELF_SWIPE.SHARE); });
    // ScreenshotController EDIT intent 语义位（#94 二期）：缩略图点按 → Markup 浮层接管
    el.querySelector('.ss-thumb').addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!pendingShot) return; // 占位路径（光栅失败）无可编辑产物——保持 v9.94 行为
      openMarkupFromShelf();
    });
    document.body.appendChild(el);
  }
  return el;
}

/** 6s 驻留定时（touch 重置即重排；到期 tick 走 SCREENSHOT_INTERACTION_TIMEOUT 退场） */
function restartShelfTimer() {
  if (shelfTimer) { clearTimeout(shelfTimer); shelfTimer = 0; }
  if (!shelfCtl || shelfCtl.state() !== 'shown') return;
  shelfTimer = setTimeout(() => {
    if (shelfCtl && shelfCtl.tick() === SCREENSHOT_EVENT.SCREENSHOT_INTERACTION_TIMEOUT) shelfHide('timeout');
  }, shelfCtl.remainingMs() + 30);
}

function shelfHide(reason) {
  const el = document.getElementById('screenshotShelf');
  if (el) {
    el.classList.add('ss-out');
    const node = el;
    setTimeout(() => { try { node.remove(); } catch (e) {} }, 240);
  }
  if (shelfTimer) { clearTimeout(shelfTimer); shelfTimer = 0; }
  // #94 二期退场分流（saveScreenshotAndToast 语义单源 shouldAutoSave）：
  // timeout=自动落盘 / delete=丢弃 / share=分享面板接管（不落盘，AOSP 语义）/ edit=编辑器接管
  if (reason === 'timeout' && pendingShot && !pendingShot.saved) {
    try { saveScreenshotToVfs(pendingShot); } catch (e) { /* 落盘失败静默——shelf 已退场 */ }
  } else if (reason === 'delete') {
    pendingShot = null;
    if (window.showSystemToast) window.showSystemToast('已删除截屏', ICONS.trash || ICONS.close);
  } else if (reason === 'share') {
    if (window.showSystemToast) window.showSystemToast('截屏已加入分享', ICONS.share);
    if (pendingShot && !pendingShot.saved) {
      // #200 share-sheet 真实图像载荷（v9.94 text 占位升级：imageDataUrl → 相册链路）
      try { if (window.__shareSheet) window.__shareSheet.open({ title: '屏幕截图', imageDataUrl: pendingShot.dataUrl, name: pendingShot.name, from: '' }); } catch (e) {}
      pendingShot = null;
    } else {
      try { if (window.__shareSheet) window.__shareSheet.open({ title: '屏幕截图', text: 'md3 屏幕截图（光栅源不可用）', from: '' }); } catch (e) {}
    }
  }
  // reason === 'edit'：pendingShot 移交 Markup 浮层，不落盘不丢弃，由浮层出口结算
}

/** Shelf 手势退场（左滑删除 / 上滑分享语义位；DOM 以同路径按钮承载） */
function shelfDismiss(reason) {
  if (shelfCtl && shelfCtl.swipe(reason)) shelfHide(reason);
}

/**
 * #94 二期：截图落盘（ImageExporter 网页等价——validateExport 校验单源 + VFS PNG +
 * Markup 伴生 .markup.json（OCR 消费入口预埋 #58/#59）+ 快门音第二调用点）。
 * @param {{name:string, dataUrl:string, width:number, height:number, markupJson?:string|null}} shot
 * @returns {Promise<string|null>} 落盘路径；失败 null（反馈全在录：toast）
 */
async function saveScreenshotToVfs(shot) {
  if (!shot || typeof shot.dataUrl !== 'string') return null;
  const v = validateExport({ width: shot.width, height: shot.height, dataUrl: shot.dataUrl });
  if (!v.ok) { if (window.showSystemToast) window.showSystemToast(`截图导出校验失败：${v.error}`, ICONS.close); return null; }
  const pngPath = `${SCREENSHOTS_DIR}/${shot.name}`;
  try {
    const r = await window.__vfs.write(pngPath, shot.dataUrl);
    if (r && r.ok === false) { if (window.showSystemToast) window.showSystemToast('截图保存失败', ICONS.close); return null; }
    if (shot.markupJson) {
      const sidecar = sidecarPathFor(pngPath);
      if (sidecar) await window.__vfs.write(sidecar, shot.markupJson);
    }
  } catch (e) { return null; }
  lastSavedPath = pngPath;
  shot.saved = true;
  // 快门音第二调用点（saveScreenshotAndToast——v9.94 裁决「光栅源接入后启用双调用点」兑现）
  if (isScreenshotSoundAt('saveScreenshotAndToast')) { try { playSfx('screenshot'); } catch (e) {} }
  if (window.showSystemToast) window.showSystemToast(`已保存到 ${SCREENSHOTS_DIR}`, ICONS.photo_camera);
  return pngPath;
}

/**
 * #94 二期：shelf 缩略图点按 = ScreenshotController EDIT intent（Markup 浮层接管）。
 * 浮层出口即结算：save/share/close 均不回 shelf（AOSP 编辑器全屏接管语义）。
 */
function openMarkupFromShelf() {
  if (!pendingShot) return Promise.resolve({ kind: 'busy' });
  const shot = pendingShot;
  shelfHide('edit');
  return openMarkupEditor(shot, {
    onSave: (exp) => saveScreenshotToVfs({ name: screenshotFileName(new Date()), dataUrl: exp.dataUrl, width: exp.width, height: exp.height, markupJson: exp.markupJson }),
    onShare: (exp) => { try { if (window.__shareSheet) window.__shareSheet.open({ title: '屏幕截图', imageDataUrl: exp.dataUrl, name: shot.name, from: '' }); } catch (e) {} },
    onExportError: (err) => { if (window.showSystemToast) window.showSystemToast(`截图导出校验失败：${err}`, ICONS.close); },
  }).then((r) => {
    if (r && r.kind !== 'busy') pendingShot = null;
    return r;
  });
}

/** #94 二期：shelf 超时可注入（e2e 用；0/未设 = AOSP SCREENSHOT_CORNER_DEFAULT_TIMEOUT_MILLIS 默认） */
function shelfTimeoutMs() {
  const t = window.__screenshot && Number(window.__screenshot.timeoutMs);
  return Number.isFinite(t) && t > 0 ? t : undefined;
}

/**
 * 截屏触发（recent-apps 截屏按钮 / window.__screenshot.capture 桥 / Ctrl+Shift+S / 全局动作）：
 * 白闪 → 快门音（startAnimation 调用点）→ 光栅源（#94 二期，失败回退 v9.94 占位）→
 * 角标入场（真缩略图）→ 6s 驻留计时（超时自动落盘）。
 * @param {string} sourceApp 触发源（toast/调试标注）
 */
async function captureScreenshot(sourceApp) {
  // ① 白闪（startAnimation：动画即响调用点，与快门音同帧）
  ensureShelfFlash();
  // ② 快门音：isScreenshotSoundAt 白名单判定（ScreenshotController.kt 双调用点单源）
  if (isScreenshotSoundAt('startAnimation')) { try { playSfx('screenshot'); } catch (e) {} }
  // ③ 防覆盖：上张未落盘 → 先自动保存（AOSP 每次截图独立流程的网页等价）
  if (pendingShot && !pendingShot.saved) { try { await saveScreenshotToVfs(pendingShot); } catch (e) {} }
  // ④ 光栅源（#94 二期 #196「光栅另案」承接）：DOM→SVG foreignObject→Canvas；同源门/装载失败
  //    回退 v9.94 占位路径（缩略图 = 顶部卡图标，编辑/图像分享不可用——诚实降级）
  let shot = null;
  try { shot = await rasterizeViewport(); } catch (e) { shot = null; }
  if (shot) {
    pendingShot = { ...shot, name: screenshotFileName(new Date()), saved: false, markupJson: null };
  } else {
    pendingShot = null;
    if (window.showSystemToast && sourceApp !== 'recent-apps') {
      window.showSystemToast('已截取屏幕（光栅源不可用，仅占位缩略图）', ICONS.photo_camera);
    }
  }
  // ⑤ 角标入场
  shelfCtl = createScreenshotShelf({ timeoutMs: shelfTimeoutMs() });
  shelfCtl.enter();
  const el = ensureShelfEl();
  el.classList.remove('ss-out');
  if (pendingShot) {
    el.querySelector('.ss-thumb').innerHTML = `<img src="${pendingShot.dataUrl}" alt="截屏缩略图">`;
    el.querySelector('.ss-app').textContent = '屏幕截图';
  } else {
    let topId = '', topName = '';
    const deck = document.getElementById('recentCardsDeck');
    const topCard = deck && deck.querySelector('.recent-app-card');
    if (topCard && topCard.dataset.appId) {
      topId = topCard.dataset.appId;
      const app = initialApps.find((a) => a && a.id === topId);
      topName = app ? app.name : topId;
    }
    el.querySelector('.ss-thumb').innerHTML = getAppIconSVG(topId || 'settings');
    el.querySelector('.ss-app').textContent = topName ? `${topName} · 屏幕截图` : '屏幕截图';
  }
  // ⑥ 6s 驻留计时（SCREENSHOT_CORNER_DEFAULT_TIMEOUT_MILLIS；超时 = 自动落盘）
  restartShelfTimer();
  if (window.showSystemToast && sourceApp === 'recent-apps') {
    // 触发源提示（AOSP saveScreenshotAndToast 的 toast 位；快门音不重播——裁决在录）
    window.showSystemToast('已截取屏幕', ICONS.photo_camera);
  }
}

/** 录屏倒计时步进驱动（每秒 tick；进入 recording 后清表——光栅管线另案在录） */
function startRecordTick() {
  if (recordTickTimer) clearInterval(recordTickTimer);
  recordTickTimer = setInterval(() => {
    if (!recordCtl) { if (recordTickTimer) { clearInterval(recordTickTimer); recordTickTimer = 0; } return; }
    const s = recordCtl.tick();
    if (recordCtl.state() === 'recording' || s === null) {
      if (recordTickTimer) { clearInterval(recordTickTimer); recordTickTimer = 0; }
    }
  }, COUNTDOWN_INTERVAL_MS);
}

/** 录屏准出状态机实例 + window 桥（headless 可测；DOM 对话框随 #34 磁贴编辑器同期） */
if (!recordCtl) recordCtl = createRecordingController({});
if (!window.__screenRecord) {
  window.__screenRecord = {
    start: (o) => { const ok = recordCtl.startCountdown(o); if (ok) startRecordTick(); return ok; },
    tick: () => recordCtl.tick(),
    cancel: () => { const ok = recordCtl.cancel(); if (ok && recordTickTimer) { clearInterval(recordTickTimer); recordTickTimer = 0; } return ok; },
    state: () => recordCtl.state(),
    cancelled: () => recordCtl.cancelled(),
    session: () => recordCtl.session(),
    remainingMs: () => recordCtl.remainingMs(),
    AUDIO_SOURCES,
    DELAY_MS: COUNTDOWN_DELAY_MS,
    INTERVAL_MS: COUNTDOWN_INTERVAL_MS,
  };
}
if (!window.__screenshot) {
  window.__screenshot = {
    capture: () => captureScreenshot('bridge'),
    shelfState: () => (shelfCtl ? shelfCtl.state() : 'idle'),
    shelfRemainingMs: () => (shelfCtl ? shelfCtl.remainingMs() : 0),
    // #94 二期扩展：pending/lastSaved/openMarkup（e2e 断言锚）+ timeoutMs 可注入（默认 0 = 6s）
    pending: () => (pendingShot ? { name: pendingShot.name, saved: !!pendingShot.saved, width: pendingShot.width, height: pendingShot.height, rastered: !!pendingShot.dataUrl } : null),
    lastSaved: () => lastSavedPath,
    openMarkup: () => openMarkupFromShelf(),
    timeoutMs: 0,
  };
}
