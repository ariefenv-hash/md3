// ==================== ripple-fx.js — M3E 点击涟漪全局集成（Issue #4 附件采纳） ====================
//
// AOSP android-17.0.0_r1 Expressive Ripple（RippleShader.java +
// RippleAnimationSession.java 官方原文逐值，见 docs/reference/frameworks-base/android17-ripple/）
// 接入宿主交互组件。
//
// 架构：共享单例渲染层（全屏 fixed canvas，pointer-events:none）+ 文档级事件委托 ——
//   · 全页仅 1 个 WebGL 上下文（浏览器每页上限 ~16 个，逐元素建 surface 会爆）
//   · 每个会话携带独立 origin / touch / maxRadius / 元素圆角矩形遮罩（uHasMask
//     分支，对应 AOSP RippleDrawable 以 View 边界为涟漪遮罩）与配色 uniform
//   · 颜色跟随主题：浅色 = 黑 12%（MD3 state layer 规范），深色 = 白 20%；
//     元素可经 --ripple-color 覆盖（解析 rgba() / #rgb / #rrggbb / #rgba）
//   · prefers-reduced-motion / WebGL 不可用：静默降级为无涟漪（:active 压暗仍在）

import { AnimationUtils } from './aosp/overscroller.js';
import { isReduceMotionActive } from './aosp/a11y-settings.js';
import { ExpressiveRippleSurface, RippleAnimationSession, computeTurbulenceUniforms } from './aosp/expressive-ripple.js';
// 2026-12-06 视觉样式来源统一：全站 sparkle 唯一取值出口（AOSP17 RippleDrawable.java L159）
import { AOSP_SPARKLE_COLOR } from './aosp/visual-tokens.js';
const AOSP_SPARKLE_ALPHA = ((AOSP_SPARKLE_COLOR >>> 24) & 255) / 255; // 0x8d/255 ≈ 0.553

// v7.61 统一覆盖：宿主侧全部可点反馈组件统一走 M3E Expressive 粒子涟漪（此前仅
// 4 类组件有涟漪，磁贴外的面板按钮 / 通知卡 / 设置行 / 返回键 / 小窗按钮等各自
// 只有 :active 压暗，观感割裂）。桌面图标 / Dock 不在其列 —— 桌面有自己的
// 缩放反馈体系，与 Android 桌面（图标无涟漪）一致。
const RIPPLE_SELECTOR = [
  '.md3-list-item', '.md3-btn', '.qs-tile-pill', '[data-ripple]',
  '.tp-row',                                          // 设置行（双栏左栏 / 窄格局单栏）
  '.noti-card',                                       // 通知卡片（点击展开/跳转）
  '.noti-footer-btn', '.qs-action-btn', '.noti-media-btn', // 面板底部操作 / 媒体控制
  '.csh-right',                                       // 统一 Shade 小头部状态胶囊
  '.ga-item',                                         // 电源菜单动作项（v9.94 #113 竖列重构）
  '.edit-tiles-back', '.edit-tiles-undo',             // 磁贴编辑 AppBar
  '.back-btn',                                        // 应用返回键
  '.mini-btn',                                        // 小窗 header 按钮
  // v7.66 文件应用接入：.fj-rpl = 文件行/清理行/分类卡（div 旧手写 fj-ink 波纹
  // 退役），.fj-gitem = 网格项；其余 .fj-btn/.fj-ibtn/.fj-nitem/.fj-ritem/
  // .fj-sh-item/.fj-chip 均为 <button>，已被下方 button 兜底覆盖
  '.fj-rpl', '.fj-gitem',
  'button',                                           // 兜底：其余原生按钮（对话框/脚注等）
].join(', ');

let layer = null;
let initialized = false;

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

/**
 * fix(v8.13, #38)：多会话叠加时的 sparkle 粒子透明度治理。
 * 【超越项 · Web 平台适配，非 AOSP 真值】AOSP 每个 ripple 是独立 RippleForeground /
 * RenderNode，不存在「多会话共画一个全屏 canvas」；官方 DEFAULT_EFFECT_COLOR =
 * 0x8dffffff（RippleDrawable.java L159，alpha ≈0.553），四份官方原文均无按活跃会话数
 * 缩放 alpha 的逻辑。本实现为全屏单 canvas 多会话叠绘（premultiplied over）——n 层同位置
 * sparkle 叠加 = 1-(1-0.9)^n → 3 层即 ≈99.9% 纯白，用户实测呈「白色块状残留」。
 * 波纹颜色为低 alpha（12%/20%），over 合成 1-(1-a)^n 自动收敛无需干预；唯独
 * sparkle 高 alpha 需按 1/n 衰减以消除「白色块状残留」。该 1/n 是自创的 Web 平台
 * 适配项（放弃的权威行为：AOSP 每涟漪独立绘制、不做跨会话 alpha 衰减），不得称为源码规则。
 * @param {number} n 当前帧活跃会话数
 * @returns {number} sparkle alpha 乘数（n<2 恒 1，n≥2 返回 1/n）
 */
export function rippleSparkleAlphaScale(n) {
  if (!(n >= 2)) return 1;   // 防御：NaN/0/负数一律视为单会话
  return 1 / n;
}

/** 解析 CSS 颜色字符串 → [r,g,b,a] 0..1（不支持则返回 null） */
export function parseColorToVec4(str) {
  if (!str) return null;
  const s = str.trim();
  let m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) {
      const a = parts.length > 3 ? clamp01(parts[3]) : 1;
      return [parts[0] / 255, parts[1] / 255, parts[2] / 255, a];
    }
    return null;
  }
  m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let hex = m[1];
    if (hex.length === 3 || hex.length === 4) hex = hex.split('').map((c) => c + c).join('');
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const a = hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return [r, g, b, a];
  }
  return null;
}

/** 浅色主题判定（theme-mode.css 约定：body.light-theme） */
function isLightTheme() {
  return !!(document.body && document.body.classList.contains('light-theme'));
}

class SharedRippleLayer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'md-ripple-layer';
    Object.assign(this.canvas.style, {
      position: 'fixed', inset: '0', width: '100vw', height: '100vh',
      zIndex: '2147483000', pointerEvents: 'none',
    });
    document.body.appendChild(this.canvas);

    // ExpressiveRippleSurface 仅作 shader/program 载体（编译+驱动预热）；
    // 会话循环由本层全权驱动（origin/遮罩/配色按会话注入）
    this.surface = null;
    this.surfaceFailed = false;
    this.sessions = [];
    this.pointers = new Map();   // pointerId -> session
    this._running = false;
    this._raf = this._raf.bind(this);

    this._resize = () => this._resizeCanvas();
    window.addEventListener('resize', this._resize, { passive: true });
    this._resizeCanvas();

    this._onDown = (e) => this._handleDown(e);
    this._onMove = (e) => this._handleMove(e);
    this._onUp = (e) => this._handleUp(e);
    document.addEventListener('pointerdown', this._onDown, true);
    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerup', this._onUp, { passive: true });
    window.addEventListener('pointercancel', this._onUp, { passive: true });

    // Web 平台适配（AOSP 无对应逻辑）：上下文丢失后清场并允许下次交互惰性重建，
    // 避免旧 surface 失效句柄持续驱动 rAF。preventDefault 允许浏览器派发 restored。
    /** @type {(e: Event) => void} */
    this._onContextLost = (e) => {
      e.preventDefault();
      this._running = false;
      this.sessions.length = 0;
      this.pointers.clear();
      this.surface = null;
      this.surfaceFailed = false;
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost);

    // 2026-12-06 稳定性：页签隐藏时浏览器暂停 rAF，未放完的涟漪会停在最后一帧。
    // 回前台第一帧才恢复循环 → 用户会看到一帧残留涟漪。隐藏时直接清场并把
    // canvas 清成全透明，恢复后由下一次交互重新惰性起链（AOSP 无 DOM 隐藏语义，
    // 属 Web 平台适配；AOSP RippleDrawable 由 Window 不可见自然停止绘制）。
    /** @type {() => void} */
    this._onVisibilityHidden = () => {
      if (!document.hidden) return;
      this._running = false;
      this.sessions.length = 0;
      this.pointers.clear();
      const gl = this.surface && this.surface.mGl;
      if (gl) {
        try { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } catch (e) {}
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityHidden);
  }

  /** 惰性初始化 WebGL surface（首次真实涟漪时，失败即永久降级） */
  _ensureSurface() {
    if (this.surface || this.surfaceFailed) return;
    try {
      const surface = new ExpressiveRippleSurface(this.canvas, {
        // sparkle 取唯一真源 AOSP_SPARKLE_COLOR（0x8dffffff），与开关状态层同值
        color: 0x73FFFFFF, sparkleColor: AOSP_SPARKLE_COLOR,
      });
      if (!surface.mSupported) { this.surfaceFailed = true; return; }
      this.surface = surface;
      this._syncSurfaceResolution();
    } catch (e) {
      this.surfaceFailed = true;
    }
  }

  _resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    // fix(v8.07)：以实测显示尺寸为准（不再信任 100vw/100vh ≈ innerWidth/innerHeight
    // 的假设 —— 安卓上 100vh = large viewport ≠ innerHeight（URL 栏动态视口），
    // 老内核 URL 栏收展时 resize 事件还会丢失 → buffer 与显示域错位、涟漪大幅偏离）
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round((r.width || window.innerWidth || 1) * dpr));
    const h = Math.max(1, Math.round((r.height || window.innerHeight || 1) * dpr));
    this.canvas.width = w;
    this.canvas.height = h;
    if (this.surface) this._syncSurfaceResolution();
  }

  _syncSurfaceResolution() {
    const gl = this.surface.mGl;
    if (!gl) return;
    const w = this.canvas.width, h = this.canvas.height;
    gl.uniform2f(this.surface.mU.uResolutionScale, 1 / w, 1 / h);
    gl.uniform2f(this.surface.mU.uNoiseScale, 2.1 / w, 2.1 / h);
    // fix(v8.07)：uH（gl_FragCoord 翻转基准）已退役，改为顶点插值用的 buffer 尺寸
    gl.uniform2f(this.surface.mU.uBufSize, w, h);
  }

  _handleDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const el = e.target && e.target.closest ? e.target.closest(RIPPLE_SELECTOR) : null;
    if (!el) return;
    if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return;
    if (isReduceMotionActive()) return;

    this._ensureSurface();
    if (!this.surface) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // fix(v8.07)：坐标域实测校准 —— 全部坐标改为相对 canvas 实测 rect（设备像素），
    // 不再假设 canvas 覆盖整个视口（body 带 filter/transform 时 fixed 基准漂移、
    // 安卓 100vh ≠ innerHeight、老内核 resize 丢失等全部失配源一次性免疫）。
    const crect = this.canvas.getBoundingClientRect();
    if (Math.abs(crect.width * dpr - this.canvas.width) > 1 ||
        Math.abs(crect.height * dpr - this.canvas.height) > 1) {
      this._resizeCanvas();
    }

    // 视口内可视区域与元素 bounds 求交（列表滚动时涟漪不越过滚动口）
    const vw = window.innerWidth, vh = window.innerHeight;
    const cx0 = Math.max(rect.left, 0), cy0 = Math.max(rect.top, 0);
    const cx1 = Math.min(rect.right, vw), cy1 = Math.min(rect.bottom, vh);
    if (cx1 <= cx0 || cy1 <= cy0) return;

    const now = AnimationUtils.currentAnimationTimeMillis();
    const session = new RippleAnimationSession(
      (rect.left + rect.width / 2 - crect.left) * dpr,   // origin = 视图中心（相对 canvas，设备像素）
      (rect.top + rect.height / 2 - crect.top) * dpr,
      (e.clientX - crect.left) * dpr, (e.clientY - crect.top) * dpr,
      now,
    );
    // 会话专属 maxRadius：RippleComponent.getTargetRadius(bounds) = 半对角线，
    // RippleShader.setRadius 内 ×2.3 —— 逐会话注入（共享层不能再用 surface 初值）
    session.maxRadius = Math.hypot(rect.width / 2, rect.height / 2) * 2.3 * dpr;
    // 遮罩（AOSP in_hasMask 分支）：元素圆角矩形 × 可视交集（相对 canvas，设备像素）
    session.mask = {
      has: 1,
      rect: [(cx0 - crect.left) * dpr, (cy0 - crect.top) * dpr,
             (cx1 - crect.left) * dpr, (cy1 - crect.top) * dpr],
      // fix(v8.07)：borderRadius 是 CSS 像素，遮罩域是设备像素 —— 漏乘 dpr
      radius: (parseFloat(getComputedStyle(el).borderRadius) || 0) * dpr,
    };
    // 配色：--ripple-color 覆盖 > 主题缺省（浅=黑12% / 深=白20%，AOSP colorControlHighlight）
    const cssColor = getComputedStyle(el).getPropertyValue('--ripple-color').trim();
    session.color = parseColorToVec4(cssColor) || (isLightTheme() ? [0, 0, 0, 0.12] : [1, 1, 1, 0.20]);
    session.sparkle = [1, 1, 1, AOSP_SPARKLE_ALPHA];

    // fix(v7.42)：宿主层级追踪 —— Android 涟漪绘制在宿主 View 自身图层内，被更高层
    // 窗口（二级菜单/弹窗/应用窗）覆盖后自然不可见；本实现是全局单层 canvas
    //（z 2147483000），不追踪就会把旧层涟漪画在新层界面之上（实测：点菜单项后
    // 二级菜单滑入，未放完的涟漪完整浮在其上）。记录宿主元素与涟漪几何，
    // 逐帧采样覆盖状态，被覆盖即 90ms 快速消散（_raf 内处理）。
    session.originEl = el;
    session.cx = (rect.left + rect.width / 2);
    session.cy = (rect.top + rect.height / 2);
    // 采样域 = 元素 bounds × 视口交集（与 mask 同域，CSS 像素，内缩 2px 防边缘穿透）
    session.sx0 = cx0 + 2; session.sy0 = cy0 + 2;
    session.sx1 = cx1 - 2; session.sy1 = cy1 - 2;
    session.coverFadeStart = -1;

    this.sessions.push(session);
    this.pointers.set(e.pointerId, session);
    // fix(v8.07)：move 阶段沿用 down 时的 canvas rect（避免手势中途 rect 漂移）
    this._downRect = crect;
    this._ensureLoop();
  }

  _handleMove(e) {
    const s = this.pointers.get(e.pointerId);
    if (!s) return;
    const dpr = window.devicePixelRatio || 1;
    const cr = this._downRect || this.canvas.getBoundingClientRect();
    s.touchX = (e.clientX - cr.left) * dpr;
    s.touchY = (e.clientY - cr.top) * dpr;
  }

  _handleUp(e) {
    const s = this.pointers.get(e.pointerId);
    if (!s) return;
    s.requestExit(AnimationUtils.currentAnimationTimeMillis());
    this.pointers.delete(e.pointerId);
  }

  /**
   * fix(v7.42)：涟漪宿主仍可见性采样 —— 中心 + 四角共 5 点 hit-test。
   * 任一样点命中的元素既不是宿主、也不在宿主子树内、也不是宿主的祖先，
   * 即判定宿主被更高层界面遮挡/宿主已移除。部分覆盖（二级菜单滑入中途）
   * 时角点先被遮住 → 提前消散，避免涟漪浮在滑入层之上。
   */
  _hostVisible(s) {
    const el = s.originEl;
    if (!el || !el.isConnected) return false;
    if (typeof document.elementFromPoint !== 'function') return true;
    const pts = [
      [s.cx, s.cy],
      [s.sx0, s.sy0], [s.sx1, s.sy0],
      [s.sx0, s.sy1], [s.sx1, s.sy1],
    ];
    for (let i = 0; i < pts.length; i++) {
      const hit = document.elementFromPoint(pts[i][0], pts[i][1]);
      if (!hit) continue;                     // 样点落在视口外/无可命中 → 该点不判覆盖
      if (hit === el || el.contains(hit) || hit.contains(el)) continue;
      return false;                           // 样点被无关层占据 → 宿主被遮挡
    }
    return true;
  }

  _ensureLoop() {
    if (this._running) return;
    this._running = true;
    requestAnimationFrame(this._raf);
  }

  /** 异常兜底（Web 平台适配）：GL 调用抛错时复位 _running，否则 _ensureLoop 会
   *  永远直接 return、涟漪永久失效；清空会话后等下一次交互重建 surface。 */
  _raf() {
    try {
      this._renderFrame();
    } catch (e) {
      this._running = false;
      this.sessions.length = 0;
      this.pointers.clear();
      this.surface = null;
      this.surfaceFailed = false;
    }
  }

  _renderFrame() {
    const surface = this.surface;
    if (!surface) { this._running = false; return; }
    const gl = surface.mGl;
    const U = surface.mU;
    const now = AnimationUtils.currentAnimationTimeMillis();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // fix(v8.13)：update/淘汰与绘制两段式——先得出本帧实际绘制的会话集合，
    // 才能按活跃会话数 n 施加 sparkle 1/n 叠加治理（#38）。
    const drawing = [];
    this.sessions = this.sessions.filter((s) => {
      s.update(now);
      if (s.finished) return false;
      // fix(v7.42)：宿主被更高层界面覆盖（或已移除）→ 90ms 快速消散。
      // alphaScale 与 exit 渐隐独立相乘：涟漪不再穿越二级菜单/弹窗/应用窗层级。
      if (s.coverFadeStart === -1 && !this._hostVisible(s)) {
        s.coverFadeStart = now;
      }
      let alphaScale = 1;
      if (s.coverFadeStart !== -1) {
        const t = (now - s.coverFadeStart) / 90;
        if (t >= 1) return false;             // 消散完毕，提前移除会话
        alphaScale = 1 - t;
      }
      s._alphaScale = alphaScale;
      drawing.push(s);
      return true;
    });
    // 超越项（Web 平台适配，AOSP 无此逻辑）：n≥2 活跃会话时 sparkle alpha ×1/n，
    // 避免全屏单 canvas 多会话叠绘在 premultiplied over 下趋近纯白
    // （用户实测「电池行下白色块状残留」）。波纹低 alpha 不动，over 合成自收敛。
    const sparkleScale = rippleSparkleAlphaScale(drawing.length);
    for (const s of drawing) {
      // exit 阶段 noise 已停（AOSP loop animator 同样 cancel）：
      // turbulence uniforms 冻结为退出时的值，避免每帧三角函数
      if (!s.exiting || s.turbCache === undefined) {
        s.turbCache = computeTurbulenceUniforms(s.noisePhase);
      }
      const tu = s.turbCache;
      // 逐会话注入 uOrigin（AOSP RippleAnimationSession 每会话 setOrigin(bounds 中心)）。
      // 此前共享层只把视图中心算进 session.originX/Y，却从未写进 uniform —— shader 的
      // center = mix(in_touch, in_origin, sat(progress*2)) 一直把 in_origin 停留在
      // ExpressiveRippleSurface 初始化时的 canvas 中心 (w/2,h/2)，所有涟漪都朝屏幕中心
      // 滑走：设置页行靠左/靠上时偏移最明显，即「点击涟漪错位」根因。
      gl.uniform2f(U.uOrigin, s.originX, s.originY);
      gl.uniform2f(U.uTouch, s.touchX, s.touchY);
      gl.uniform1f(U.uProgress, s.progress);
      gl.uniform1f(U.uNoisePhase, s.noisePhase * 0.001);
      gl.uniform1f(U.uTurbulencePhase, s.noisePhase);
      gl.uniform2f(U.uTCircle1, tu.tCircle1[0], tu.tCircle1[1]);
      gl.uniform2f(U.uTCircle2, tu.tCircle2[0], tu.tCircle2[1]);
      gl.uniform2f(U.uTCircle3, tu.tCircle3[0], tu.tCircle3[1]);
      gl.uniform2f(U.uTRotation1, tu.tRotation1[0], tu.tRotation1[1]);
      gl.uniform2f(U.uTRotation2, tu.tRotation2[0], tu.tRotation2[1]);
      gl.uniform2f(U.uTRotation3, tu.tRotation3[0], tu.tRotation3[1]);
      gl.uniform1f(U.uMaxRadius, s.maxRadius);
      if (s.mask) {
        gl.uniform1f(U.uHasMask, s.mask.has);
        gl.uniform4f(U.uMaskRect, s.mask.rect[0], s.mask.rect[1], s.mask.rect[2], s.mask.rect[3]);
        gl.uniform1f(U.uMaskRadius, s.mask.radius);
      } else {
        gl.uniform1f(U.uHasMask, 0);
      }
      gl.uniform4f(U.uColor, s.color[0], s.color[1], s.color[2], s.color[3] * s._alphaScale);
      gl.uniform4f(U.uSparkleColor, s.sparkle[0], s.sparkle[1], s.sparkle[2],
        s.sparkle[3] * s._alphaScale * sparkleScale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (this.sessions.length > 0 || this.pointers.size > 0) {
      requestAnimationFrame(this._raf);
    } else {
      this._running = false;
    }
  }

  destroy() {
    window.removeEventListener('resize', this._resize);
    document.removeEventListener('pointerdown', this._onDown, true);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    document.removeEventListener('visibilitychange', this._onVisibilityHidden);
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    layer = null;
  }
}

/** 文档级初始化（幂等；WebGL/环境不支持时静默降级） */
export function initRippleFx() {
  if (initialized) return;
  initialized = true;
  if (typeof document === 'undefined' || !document.body) return;
  try {
    layer = new SharedRippleLayer();
  } catch (e) {
    layer = null;
  }
  // E2E 透视（与 __state / __qsDebug 同惯例）
  if (typeof window !== 'undefined') {
    window.__rippleDebug = __rippleDebug;
  }
}

/** 测试/调试透视 */
export function __rippleDebug() {
  return {
    active: !!layer,
    sessions: layer ? layer.sessions.length : 0,
    pointers: layer ? layer.pointers.size : 0,
    webgl: !!(layer && layer.surface),
  };
}
