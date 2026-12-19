// ==================== dual-shade.js — Android 17 Dual Shade 分家模式 ====================
// 真源：docs/reference/frameworks-base/android17-shade（LineageOS 24.0 = A17 基线）
//  * ShadeMode.kt：Split 已 @Deprecated；scene container 启用时仅 Single / Dual
//  * ShadeModeInteractor.kt + shade_config.xml：Settings.Secure.DUAL_SHADE 用户开关，
//    无显式偏好时取 config_dualShadeEnabledByDefault=true（出厂默认 Dual）
//  * shade_config.xml：config_isFullWidthShade=true、config_invocationGestureSplitRatio=0.75
//    （start edge→0.75 开通知 / 0.75→end 开 QS）
//  * OverlayShade.kt：isFullWidth → Alignment.TopCenter；宽 shade_panel_width=600dp；
//    isFloating=false → 顶部圆角 0 / 底部 46dp（sw600dp 36dp）；小屏两板 sharing a space
//  * OverlayShade.Colors.panelBackground(blurSupported=transparencyEnabled, withScrim=false)：
//    面板是半透明材质而非纯色；OverlayScrim 暗化 + #86-H2 全屏 depth-blur + 面板级
//    backdrop-filter（A17 强化层）+ v7.81 预烘焙壁纸模糊画布，三层叠加透出壁纸
//  * GridLayoutTypeRepository.kt：dualShadeLayoutType=InfiniteGridLayoutType（Dual 无分页）
//  * 设置页 Panels = Separate / Combined (classic)；QS 面板顶行 pencil+gear 左 / 电源符号右
//  * ShadeInterpolation.kt（#144 逐字直译 → aosp/shade-interpolation.js）：拖拽跟手期 scrim α
//    由 expansion 连续映射（0→0.5 走完，替代本模块原 .open 类二元切换），松手动画期交回
//    CSS 类过渡；拖拽期 bf 硬切（frost↔motion 互斥律，v8.95 既有设计律）

import { getNotificationScrimAlpha } from './aosp/shade-interpolation.js';
import { tweenPanelBlurProgress, setPanelBlurProgress } from './desktop-blur.js';

const MODE_KEY = 'android17:shadeMode';
const GESTURE_SPLIT_RATIO = 0.75; // config_invocationGestureSplitRatio

let suppressNextSettingsClick = false;
let dualFrostTimer = 0;

/* A17 OverlayShade 材质：panelBackground(blurSupported=transparencyEnabled) 为半透明色，
   OverlayScrim 之外还有 #86-H2 全屏 depth-blur underlay（强化层）与 v7.81 预烘焙
   壁纸模糊画布 —— 三层叠加，通知/控制中心区域绝非纯色。
   frost↔motion 互斥律：跟手/开合 motion 期不挂静态 bf（软件光栅逐帧重滤波开销极高），
   落定后一次性淡入；面板级 backdrop-filter 由 .dragging/.no-anim CSS 硬切。 */
function stopDualFrost() {
  if (dualFrostTimer) { clearTimeout(dualFrostTimer); dualFrostTimer = 0; }
  document.querySelectorAll('.dual-panel.frost-on').forEach((p) => p.classList.remove('frost-on'));
  const u = document.getElementById('ppBlurUnderlay');
  if (u && u.classList.contains('on')) {
    u.style.transition = 'none';
    u.classList.remove('on');
    void u.offsetWidth; // 强制重排：立即脱离 bf 合成路径
    u.style.transition = '';
  }
}

function syncDualFrost(open, keepFrost = false) {
  // 切板（sharing a space 收一块开一块）且 underlay 已落定：模糊层保持连续，
  // 不摘 frost 也不重播 340ms 落定计时 —— 旧实现 stopDualFrost() 无条件摘掉
  // 面板级 bf 再等计时器挂回，切板瞬间会闪一帧「面板失去材质」。
  if (keepFrost && open) {
    document.querySelectorAll('.dual-panel.frost-on:not(.open)').forEach((p) => p.classList.remove('frost-on'));
    document.querySelectorAll('.dual-panel.open').forEach((p) => p.classList.add('frost-on'));
    return;
  }
  stopDualFrost();
  if (!open) { tweenPanelBlurProgress(0, 250); return; }
  tweenPanelBlurProgress(1, 300);
  dualFrostTimer = setTimeout(() => {
    dualFrostTimer = 0;
    if (!isDualPanelOpen('notif') && !isDualPanelOpen('qs')) return;
    document.getElementById('ppBlurUnderlay')?.classList.add('on');
    document.querySelectorAll('.dual-panel.open').forEach((p) => p.classList.add('frost-on'));
  }, 340); // 与 openPullPanel 的 scheduleUnderlaySettle 同节拍（motion 落定）
}

/** 经典轨道 scene morph 折叠态内联残留清理（Dual 浮板接管活节点后无 p=1 落帧）。
 *  启动序列 initPullDownGesture 先于 initDualShade，applySceneMorph(0) 已把
 *  #qsTilesContainer 磁贴写成 opacity:0；迁入 Dual QS 面板后若不复位，
 *  控制中心整片磁贴（含图标）永久不可见。只清本模块迁移链涉及的内联位，
 *  不动主题/布局样式。 */
function clearClassicMorphResiduals() {
  ['qsTilesContainer', 'qqsTilesContainer'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.querySelectorAll('.qs-tile-pill').forEach((p) => {
      p.style.opacity = '';
      p.style.transform = '';
    });
  });
  const qsColumn = document.getElementById('qsColumn');
  if (qsColumn) {
    qsColumn.style.opacity = '';
    qsColumn.style.visibility = '';
    qsColumn.style.pointerEvents = '';
  }
  document.getElementById('pullPanelsTrack')?.classList.remove('scene-morphing');
}

/** 当前面板模式：'dual'（Separate 分家，A17 出厂默认）| 'classic'（Combined 经典单面板）
 *  解析链 = ShadeModeInteractor.kt：body dataset（URL/启动写入）> localStorage 用户偏好
 *  > config_dualShadeEnabledByDefault=true；脏值一律回落出厂默认。 */
export function getShadeMode() {
  if (document.body.dataset.shadeMode) return document.body.dataset.shadeMode;
  let m = 'dual'; // config_dualShadeEnabledByDefault=true（无显式偏好时出厂默认 Dual）
  try { m = localStorage.getItem(MODE_KEY) || 'dual'; } catch (e) { /* 忽略 */ }
  if (m !== 'dual' && m !== 'classic') m = 'dual';
  return m;
}

export function setShadeMode(mode) {
  if (mode !== 'dual' && mode !== 'classic') return;
  try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* 忽略 */ }
  applyMode(mode);
  document.dispatchEvent(new CustomEvent('md3-shade-mode-changed', { detail: { mode } }));
}

// v10.37 #220 ①：window 桥（与 __navBar / __setSwitchChecked 同款惯例）——设置应用页模板的
// 内联 <script>（reactivateScripts 主文档全局作用域执行，非 ESM）无法访问本模块作用域，
// 设置 → 通知 → 面板模式设置项经此通道读/写单一真源；存储即上方 MODE_KEY 既有键，
// 不新建 localStorage 键（#178 数据孤岛总纲），与 index.html Panels 弹层（长按 QS 齿轮）
// 双入口共用同一写入路径，md3-shade-mode-changed 事件双向回显。
if (typeof window !== 'undefined') {
  window.__dualShade = { getShadeMode, setShadeMode };
}

/* ---------------- DOM 迁移（classic ↔ dual 共享同一批活节点，监听器随节点走） ---------------- */

const moved = []; // { el, parent, next } 还原用

function moveInto(el, container) {
  if (!el || !container) return;
  moved.push({ el, parent: el.parentNode, next: el.nextSibling });
  container.appendChild(el);
}

function restoreAll() {
  while (moved.length) {
    const { el, parent, next } = moved.pop();
    if (parent) parent.insertBefore(el, next);
  }
}

/** 关闭经典面板（懒引用避免启动期循环依赖：pull-down-gesture 不反向依赖本模块） */
let classicCloser = null;
export function registerClassicCloser(fn) { classicCloser = fn; }

function applyMode(mode) {
  const root = document.getElementById('dualShadeRoot');
  if (!root) return;
  try {
    _applyModeInner(mode, root);
  } catch (e) {
    // 防护：迁移链异常绝不中断 main.js 启动序列（E2E 实锤教训）
    console.warn('[dual-shade] applyMode failed:', e);
  }
}

function _applyModeInner(mode, root) {
  const dual = mode === 'dual';
  document.body.dataset.shadeMode = mode;
  root.setAttribute('aria-hidden', dual ? 'false' : 'true');

  if (dual) {
    // 经典面板若开着先收起
    if (classicCloser) { try { classicCloser(); } catch (e) { /* 忽略 */ } }
    // 关闭态复位（迁移后首次展示必须从顶部滑入而非闪现；#144 跟手内联 α 一并清零防模式切换残影）
    root.querySelectorAll('.dual-panel').forEach((p) => p.classList.remove('open', 'dragging'));
    root.querySelectorAll('.dual-scrim').forEach((s) => {
      s.classList.remove('open', 'dragging', 'no-anim');
      s.style.opacity = '';
    });

    // 通知面板 = CollapsedShadeHeader + 通知滚动区（QQS 留在经典轨道内，dual 下随轨道整体隐藏）
    const np = document.getElementById('dualNotifPanel');
    moveInto(document.getElementById('collapsedShadeHeader'), np);
    moveInto(document.getElementById('notiPanelScroll'), np);
    // QS 面板 = 顶行(编辑/齿轮|电源) + 经典 QS 滚动内容（大钟头部 dual 下 CSS 隐藏）
    const qp = document.getElementById('dualQsPanel');
    let top = qp.querySelector('.dual-qs-top');
    if (!top) {
      // 骨架兜底（理论上 index.html 已内置；E2E 实锤：缺失会中断迁移链）
      top = document.createElement('div');
      top.className = 'dual-qs-top';
      top.innerHTML = '<div class="dqt-left"></div><div class="dqt-right"></div>';
      qp.appendChild(top);
    }
    moveInto(document.getElementById('qsEditBtn'), top.querySelector('.dqt-left'));
    moveInto(document.getElementById('qsSettingsBtn'), top.querySelector('.dqt-left'));
    moveInto(document.getElementById('qsPowerBtn'), top.querySelector('.dqt-right'));
    moveInto(document.getElementById('qsPanelScroll'), qp);
    // 顶行插到滚动内容之前
    qp.insertBefore(top, qp.firstChild);
    clearClassicMorphResiduals();
  } else {
    closePanel('notif', true);
    closePanel('qs', true);
    restoreAll();
  }
  syncPopoverRadios();
}

/* ---------------- 面板开合（VerticalExpandContainerSpec：顶部垂直展开 + 内容纵向 squish） ---------------- */

function panelEl(which) { return document.getElementById(which === 'notif' ? 'dualNotifPanel' : 'dualQsPanel'); }
function scrimEl(which) { return document.getElementById(which === 'notif' ? 'dualScrimNotif' : 'dualScrimQs'); }

export function openDualPanel(which) {
  // A17 ShadeMode.Dual 小屏「sharing a space」：两板共用同一顶部空间，
  // 呼起一块前先收起另一块（左右并列 = 已 @Deprecated 的 Split 形态）。
  const swapping = isDualPanelOpen(which === 'notif' ? 'qs' : 'notif');
  const frostReady = !!document.getElementById('ppBlurUnderlay')?.classList.contains('on');
  closePanel(which === 'notif' ? 'qs' : 'notif', false, true); // 切板不摘 frost，避免闪一帧
  const p = panelEl(which);
  if (!p) return;
  p.classList.add('open');           // CSS: translateY(-105%)→0 + 内容 squish 关键帧
  const s = scrimEl(which);
  if (s) { s.style.opacity = ''; s.classList.add('open'); } // #144：清跟手内联 α，交回 .open 类过渡
  syncDualFrost(true, swapping && frostReady);
}

export function closePanel(which, instant = false, skipFrost = false) {
  const p = panelEl(which);
  if (!p) return;
  const s = scrimEl(which);
  if (instant) {
    p.classList.add('no-anim');
    if (s) { s.classList.add('no-anim'); s.style.opacity = ''; } // #144：跟手内联 α 同帧瞬收，勿留渐散残影
  }
  p.classList.remove('open');
  if (s) s.classList.remove('open');
  if (instant) requestAnimationFrame(() => {
    p.classList.remove('no-anim');
    if (s) s.classList.remove('no-anim');
  });
  if (!skipFrost && !isDualPanelOpen('notif') && !isDualPanelOpen('qs')) syncDualFrost(false);
}

export function toggleDualPanel(which) {
  const p = panelEl(which);
  if (p && p.classList.contains('open')) closePanel(which);
  else openDualPanel(which);
}

export function isDualPanelOpen(which) {
  const p = panelEl(which);
  return !!(p && p.classList.contains('open'));
}

/* ---------------- 手势：顶部分区拖拽（0.75 split） ---------------- */

function bindHit(hit, which) {
  let startY = 0, dragging = false, pid = null, movedPx = 0, downTs = 0;
  const panel = () => panelEl(which);

  hit.addEventListener('pointerdown', (e) => {
    if (document.body.dataset.shadeMode !== 'dual') return;
    e.stopPropagation();
    dragging = true; pid = e.pointerId; startY = e.clientY; movedPx = 0;
    downTs = performance.now();
    const p = panel();
    p.classList.add('dragging'); // 去过渡，跟手（面板级 backdrop-filter 同步硬切）
    scrimEl(which)?.classList.add('dragging'); // #144：拖拽期 scrim 过渡硬切 + bf 硬切（frost↔motion 互斥律）
    stopDualFrost(); // 静态全屏毛玻璃退出合成路径，motion 期零重滤波
    try { hit.setPointerCapture(pid); } catch (err) { /* 忽略 */ }
  });

  hit.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pid) return;
    const dy = Math.max(0, e.clientY - startY);
    movedPx = Math.max(movedPx, Math.abs(e.clientY - startY));
    const p = panel();
    const h = p.offsetHeight || 400;
    const over = dy > h ? h + (dy - h) * 0.2 : dy; // 底部过拉阻尼
    p.style.transform = `translateY(${(-h + over).toFixed(1)}px)`;
    // #144 ShadeInterpolation：scrim α 跟手帧连续映射（expansion 0→0.5 走完 α 0→1；
    // constrainedMap 内部钳位，过拉段恒 1）。已开面板的重拖不写内联（.open 类继续持有）
    const s = scrimEl(which);
    if (s && !p.classList.contains('open')) {
      s.style.opacity = getNotificationScrimAlpha(over / h).toFixed(3);
      // 与经典轨道 applyPanelVisual 同款：跟手帧把展开进度交给预烘焙壁纸模糊画布
      //（纯合成器 opacity，不触发 backdrop 逐帧重滤波；全局开关关闭时内部 no-op）
      setPanelBlurProgress(Math.min(1, over / h));
    }
  });

  const finish = (e) => {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    const p = panel();
    const s = scrimEl(which);
    const h = p.offsetHeight || 400;
    const dy = Math.max(0, e.clientY - startY);
    p.classList.remove('dragging');
    if (s) s.classList.remove('dragging');
    p.style.transform = '';
    // #144 交接：先摘跟手内联 α 再交回 CSS 类过渡（同帧重算：过渡自拖拽当前值起步，零跳变）
    if (s) s.style.opacity = '';
    // 仅真实拖拽（>4px）才在此裁决开合；纯点击交给 click 切换（避免开着时点顶区"先关再开"）
    if (movedPx > 4) {
      // 阈值 = 0.25 高度 或 速度 > 0.6 px/ms（跟手快甩即开）
      const vy = (e.clientY - startY) / Math.max(1, performance.now() - downTs);
      if (dy > h * 0.25 || vy > 0.6) openDualPanel(which);
      else closePanel(which, true);
    }
  };
  hit.addEventListener('pointerup', finish);
  hit.addEventListener('pointercancel', (e) => {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    const p = panel();
    const s = scrimEl(which);
    p.classList.remove('dragging');
    if (s) { s.classList.remove('dragging'); s.style.opacity = ''; }
    p.style.transform = '';
  });

  // 纯点击（无拖拽位移）= 切换面板（状态栏右25%/左75% 分区，源码同构）
  hit.addEventListener('click', (e) => {
    if (document.body.dataset.shadeMode !== 'dual') return;
    e.stopPropagation();
    if (movedPx <= 8) toggleDualPanel(which);
  });
}

/* ---------------- Dual 面板内上划收起（与经典轨道同结算律） ---------------- */
// A17 OverlayShade 的展开/收起由同一竖向手势轨驱动；经典轨道在 pull-down-gesture.js
// 已有「Shade 场景向上 → 收起面板」全链（方向门控 / 滚动顶判定 / 跟手 / 速度结算 /
// 尾随 click 抑制），但 Dual 出厂默认模式下经典轨道整体隐藏，此前面板内上划完全无接管，
// 只能点 scrim 空白关闭。这里按同一结算律补上 Dual 侧通道，不新造阈值、不改开合动画。
// 注：判定式与 pull-down-gesture.js L924 逐字同值，抽成纯函数供双侧锚定与测试。

/** @returns {boolean} 是否提交收起（dy 为负的上滑位移，upwardSpeed 单位 px/ms） */
export function shouldDismissDualPanel(dy, upwardSpeed) {
  return dy < -60 || upwardSpeed > 0.35 || (dy < -30 && upwardSpeed > 0.18);
}

let dualClickSwallowUntil = 0;
function suppressDualTrailingClick() { dualClickSwallowUntil = performance.now() + 400; }

/** 提交/回弹后吞掉落点通知卡的尾随 click（v7.86 classic 同款，一次性） */
function initDualClickSwallow() {
  document.addEventListener('click', (e) => {
    if (performance.now() > dualClickSwallowUntil) return;
    dualClickSwallowUntil = 0;
    e.stopPropagation();
    e.preventDefault();
  }, true);
}

const DISMISS_SCROLL_SELECTOR = '#notiPanelScroll, #qsPanelScroll, #qsInnerScroll';
const DISMISS_CONTROL_SELECTOR =
  'input, textarea, select, [role="slider"], .md3-slider, .slider-seek, .m3-slider-root, .md3-switch, .qs-brightness, .media-progress-track';

function bindPanelDismiss() {
  const root = document.getElementById('dualShadeRoot');
  if (!root) return;
  let pid = null, startY = 0, startX = 0, downTs = 0, active = false, which = null;

  const openPanel = () => {
    const p = root.querySelector('.dual-panel.notif.open') || root.querySelector('.dual-panel.qs.open');
    return p ? { p, which: p.classList.contains('notif') ? 'notif' : 'qs' } : null;
  };

  document.addEventListener('pointerdown', (e) => {
    if (document.body.dataset.shadeMode !== 'dual') return;
    const o = openPanel();
    if (!o || !o.p.contains(e.target)) return;
    if (e.target.closest && e.target.closest(DISMISS_CONTROL_SELECTOR)) return;
    pid = e.pointerId; startY = e.clientY; startX = e.clientX;
    downTs = performance.now(); active = false; which = o.which;
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    if (pid !== e.pointerId || !which) return;
    const o = openPanel();
    if (!o || o.which !== which) return;
    const dy = e.clientY - startY, dx = e.clientX - startX;
    // 方向门控（classic L799 同值）：上滑且纵向主导才接管
    if (!active) {
      if (!(dy < -5 && Math.abs(dy) > Math.abs(dx) * 0.4)) return;
      // 滚动容器必须已在顶（classic L781/L792 同义）；不在滚区内（头部/顶行）直接放行
      const sc = e.target.closest && e.target.closest(DISMISS_SCROLL_SELECTOR);
      if (sc && sc.scrollTop > 0) return;
      active = true;
      const p = o.p;
      p.classList.add('dragging');
      scrimEl(which)?.classList.add('dragging');
      stopDualFrost(); // frost↔motion 互斥律（与 bindHit 下拉通道同款）
    }
    const p = o.p;
    const h = p.offsetHeight || 400;
    const offset = Math.max(dy * 1.08, -h); // 跟手位移，最多整板高（classic 同倍率）
    p.style.transform = `translateY(${offset.toFixed(1)}px)`;
    const s = scrimEl(which);
    if (s) s.style.opacity = getNotificationScrimAlpha(Math.max(0, 1 + dy / h)).toFixed(3);
    setPanelBlurProgress(Math.max(0, Math.min(1, 1 + dy / h)));
  }, { passive: true });

  const resetInline = (o) => {
    o.p.classList.remove('dragging');
    const s = scrimEl(o.which);
    if (s) { s.classList.remove('dragging'); s.style.opacity = ''; }
    o.p.style.transform = '';
    stopDualFrost();
  };

  const settle = (e, cancelled) => {
    if (pid !== e.pointerId || !which) return;
    const o = openPanel();
    const wasActive = active;
    pid = null; active = false;
    if (!o || o.which !== which) { if (o) resetInline(o); which = null; return; }
    which = null;
    if (!wasActive) return;
    const dy = e.clientY - startY;
    const upwardSpeed = -dy / Math.max(1, performance.now() - downTs);
    resetInline(o);
    // 同帧摘内联后交回 CSS 过渡：提交走 closePanel 的 0.42s decelerate，回弹由 .open 保持
    suppressDualTrailingClick(); // 提交与回弹都吞尾随 click（classic 同律）
    if (!cancelled && shouldDismissDualPanel(dy, upwardSpeed)) closePanel(o.which);
    else syncDualFrost(true); // 回弹后重新落定静态毛玻璃（340ms 计时与 openDualPanel 同节拍）
  };

  window.addEventListener('pointerup', (e) => settle(e, false), { passive: true });
  // pointercancel = 浏览器判给原生滚动/系统打断：绝不提交，只回弹（classic v7.38 同律）
  window.addEventListener('pointercancel', (e) => settle(e, true), { passive: true });
}

/* ---------------- Panels 模式弹层（长按 QS 齿轮呼出） ---------------- */

export function openPanelsPopover() {
  const ov = document.getElementById('panelsPopoverOverlay');
  if (!ov) return;
  ov.hidden = false;
  requestAnimationFrame(() => ov.classList.add('active'));
  syncPopoverRadios();
}

export function closePanelsPopover() {
  const ov = document.getElementById('panelsPopoverOverlay');
  if (!ov || ov.hidden) return;
  ov.classList.remove('active');
  setTimeout(() => { ov.hidden = true; }, 180);
}

function syncPopoverRadios() {
  const mode = getShadeMode();
  document.querySelectorAll('#panelsPopoverOverlay .pp-option').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.mode === mode);
  });
}

function initPopover() {
  const ov = document.getElementById('panelsPopoverOverlay');
  if (!ov) return;
  ov.addEventListener('click', (e) => {
    const opt = e.target.closest('.pp-option');
    if (opt) {
      setShadeMode(opt.dataset.mode);
      closePanelsPopover();
      return;
    }
    if (e.target === ov) closePanelsPopover();
  });

  // 长按 QS 齿轮（≥450ms）= 呼出 Panels 弹层；短按仍进设置应用（原逻辑不动）
  const gear = document.getElementById('qsSettingsBtn');
  if (gear) {
    let timer = null;
    gear.addEventListener('pointerdown', () => {
      timer = setTimeout(() => {
        timer = null;
        suppressNextSettingsClick = true;
        openPanelsPopover();
        if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) { /* 忽略 */ } }
      }, 450);
    });
    const cancel = () => { if (timer) { clearTimeout(timer); timer = null; } };
    gear.addEventListener('pointerup', cancel);
    gear.addEventListener('pointercancel', cancel);
    gear.addEventListener('pointerleave', cancel);
    gear.addEventListener('click', (e) => {
      if (suppressNextSettingsClick) { e.stopImmediatePropagation(); e.preventDefault(); suppressNextSettingsClick = false; }
    }, true);
  }
}

/* ---------------- 初始化 ---------------- */

export function initDualShade() {
  const root = document.getElementById('dualShadeRoot');
  if (!root) return;

  // URL 参数优先（E2E 用）：?shadeMode=classic|dual
  try {
    const q = new URLSearchParams(location.search).get('shadeMode');
    if (q === 'classic' || q === 'dual') { try { localStorage.setItem(MODE_KEY, q); } catch (e) { /* 忽略 */ } document.body.dataset.shadeMode = q; }
  } catch (e) { /* 忽略 */ }

  // 顶部分区命中区：高度 = 状态栏高（面板顶缘在其下，互不遮挡）
  bindHit(document.getElementById('dualHitNotif'), 'notif');
  bindHit(document.getElementById('dualHitQs'), 'qs');
  const zone = document.getElementById('dualInvocationZone');
  const sb = document.getElementById('statusBar');
  // 状态栏实测高同时写入 --md-status-bar-height：pull-panels.css 的 dual-panel top /
  // max-height / 收起外移量全靠该令牌，旧实现只写 zone 内联高、令牌仍走 30px fallback，
  // 而真实状态栏高于该 fallback → 面板顶缘压住状态栏下沿（退出相位观感即「状态栏重叠」）。
  const syncZoneH = () => {
    if (!zone || !sb) return;
    const h = sb.offsetHeight || 30;
    zone.style.height = `${h}px`;
    document.documentElement.style.setProperty('--md-status-bar-height', `${h}px`);
  };
  syncZoneH();
  window.addEventListener('resize', syncZoneH);
  bindPanelDismiss();
  initDualClickSwallow();

  // scrim 点击关闭
  ['dualScrimNotif', 'dualScrimQs'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', (e) => {
      closePanel(e.currentTarget.dataset.target);
    });
  });

  initPopover();
  applyMode(getShadeMode());
  // 启动序列收口：initQuickSettings 先于本模块执行，URL 参数/存储恢复后必须把
  // 最终模式广播一次（与 setShadeMode 同一事件通道），否则首屏网格会按出厂默认值错档。
  document.dispatchEvent(new CustomEvent('md3-shade-mode-changed', { detail: { mode: getShadeMode() } }));
}
