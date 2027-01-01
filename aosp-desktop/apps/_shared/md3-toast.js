/*! md3 toast v1 —— #268 组件统一化·Toast/Snackbar 单源（v11.61 窗 · Job 2946526）
 *  M3 Snackbar 语义（真值链三路取证，诚实标注无 arsc/布局文件的推断边界）：
 *  - 色彩角色：inverse-surface 底 / inverse-on-surface 文本 / inverse-primary 动作钮
 *    （m3.material.io styles/color/roles「Snackbar component using inverse surface for
 *    its background, inverse on surface for its text」）；令牌 = md3-tokens.css 反色组
 *    （暗 IS=N90/IOS=N20/IP=P40，浅 IS=N20/IOS=N95/IP=P80，中性 tone 基准谱映射）；
 *    无令牌环境回退 M3 基准谱字面（与既有消费面 bytebeat/python fallback 同值）。
 *  - 几何：容器圆角 4dp（material-components-android lib/snackbar/res/values/dimens.xml
 *    mtrl_snackbar_background_corner_radius=4dp，GitHub API master 实拉）、屏幕边距
 *    8dp（同源 m3_snackbar_margin=8dp）、内边距竖 14dp（design_snackbar_padding_vertical=
 *    14dp）文本横 16dp（padding_horizontal 8dp + message margin 8dp 合成）、文本 14sp
 *    （design_snackbar_text_size）、阴影 elevation 就近档 --md-shadow-2（同源
 *    design_snackbar_elevation，token 就近无裸值）。
 *  - 时长：缺省 2000ms = android.widget.Toast.LENGTH_SHORT 平台值（LENGTH_LONG=3500ms
 *    经 opts.duration 透传）；超长上限 10000ms 防呆。
 *  设计约束：
 *  - IIFE 零依赖零新增全局外泄面：仅 window.__mdToast 一个登记面（#242 登记闸口径，
 *    scan-globals CURATED_KINDS 已登记 sdk-facade）；样式随装载注入 <style>，不新增
 *    _shared/*.css（motion-tokens B3 裸曲线闸扫描面外，曲线全走 var(--md-easing-*) 令牌）；
 *  - 单实例不积压（audit-C #10「不积压齐爆」纪律同源）：重入替换文本重置计时，
 *    先 hide 再 show 一次过渡，无队列无堆叠；
 *  - 应用薄适配约定：各应用保留既有 toast(msg) 局部函数签名（测试锚不动），函数体
 *    委托 __mdToast.show —— 调用点零改动；需要 data-test 锚的应用经 opts.testId 透传。
 *  - 可达性：容器 role=status + aria-live=polite（静默播报不打断读屏）；
 *  - gravity:'top'（平台 Toast.setGravity 语义）供相机等底部被快门控件占用的场景。
 */
(function () {
  'use strict';
  if (window.__mdToast) return; // 幂等装载（防双实例防双样式注入）

  var DUR_SHORT = 2000; // android.widget.Toast.LENGTH_SHORT 平台值
  var DUR_LONG = 3500;  // android.widget.Toast.LENGTH_LONG 平台值
  var DUR_MAX = 10000;  // 防呆上限

  /* 样式注入：一次装载一次 <style>；曲线/时长全走 md3-tokens 令牌（无裸曲线） */
  var styleEl = document.createElement('style');
  styleEl.id = 'md3-toast-style';
  styleEl.textContent = [
    '.md3-toast{position:fixed;left:50%;bottom:8px;z-index:300;',
    '  transform:translateX(-50%) translateY(0);',
    '  max-width:min(90vw, 560px);',
    '  background:var(--md-inverse-surface, #e6e1e5);',
    '  color:var(--md-inverse-on-surface, #313033);',
    '  border-radius:4px;',
    '  padding:14px 16px;',
    '  font-size:var(--md-typescale-body-medium-size);line-height:var(--md-typescale-body-medium-line-height);',
    '  box-shadow:var(--md-shadow-2, 0 3px 8px rgba(0,0,0,.25), 0 2px 4px rgba(0,0,0,.15));',
    '  opacity:0;pointer-events:none;',
    '  transition:opacity var(--md-duration-short, 200ms) var(--md-easing-standard, ease),',
    '    transform var(--md-duration-short, 200ms) var(--md-easing-standard, ease);',
    '  display:flex;align-items:center;gap:8px;',
    '  word-break:break-word;}',
    '.md3-toast.md3-toast-show{opacity:1;pointer-events:auto;}',
    '.md3-toast.md3-toast-top{bottom:auto;top:8px;transform:translateX(-50%) translateY(0);}',
    '.md3-toast.md3-toast-hiding{opacity:0;}',
    /* effects 语义：位移仅 ±12px 的小入场（spatial 无关，无过冲） */
    '.md3-toast:not(.md3-toast-show){transform:translateX(-50%) translateY(12px);}',
    '.md3-toast.md3-toast-top:not(.md3-toast-show){transform:translateX(-50%) translateY(-12px);}',
    '.md3-toast .md3-toast-msg{flex:1 1 auto;}',
    '.md3-toast .md3-toast-action{flex:0 0 auto;background:none;border:0;padding:4px 8px;',
    '  margin:-4px -8px -4px 0;font:inherit;font-weight:var(--md-typescale-title-medium-weight);cursor:pointer;',
    '  color:var(--md-inverse-primary, #6750a4);border-radius:4px;}',
    '.md3-toast .md3-toast-action:active{opacity:.7;}'
  ].join('');
  (document.head || document.documentElement).appendChild(styleEl);

  var el = null;
  var msgEl = null;
  var actBtn = null;
  var timer = 0;
  var curOpts = null;

  function ensureEl() {
    if (el) return;
    el = document.createElement('div');
    el.className = 'md3-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('data-md3-toast', '');
    msgEl = document.createElement('span');
    msgEl.className = 'md3-toast-msg';
    el.appendChild(msgEl);
    document.body.appendChild(el);
    /* 动作钮懒建：仅带 action 的 show 创建（无 action 消费面零节点开销） */
  }

  function clearTimer() {
    if (timer) { clearTimeout(timer); timer = 0; }
  }

  function hide(immediate) {
    clearTimer();
    if (!el) return;
    if (immediate) {
      el.classList.remove('md3-toast-show', 'md3-toast-hiding', 'md3-toast-top');
    } else {
      el.classList.add('md3-toast-hiding');
      el.classList.remove('md3-toast-show');
      setTimeout(function () {
        el.classList.remove('md3-toast-hiding', 'md3-toast-top');
      }, 220);
    }
    curOpts = null;
  }

  /**
   * show(message, opts)：opts = { duration, action:{label,handler}, gravity:'bottom'|'top', testId }
   * 返回 el（观测面：测试经 __mdToast.el() 取容器；e2e 用 .md3-toast[data-md3-toast] 锚）。
   */
  function show(message, opts) {
    opts = opts || {};
    ensureEl();
    clearTimer();
    /* 重入：先撤上一轮过渡态，文本替换即成（单实例不积压） */
    el.classList.remove('md3-toast-hiding');

    msgEl.textContent = String(message == null ? '' : message);

    /* 动作钮：存在 action 时重建（移除旧监听语义 = 重建节点最简） */
    if (actBtn && actBtn.parentNode) actBtn.parentNode.removeChild(actBtn);
    actBtn = null;
    if (opts.action && opts.action.label) {
      actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'md3-toast-action';
      actBtn.textContent = String(opts.action.label);
      actBtn.addEventListener('click', function () {
        if (typeof opts.action.handler === 'function') opts.action.handler();
        hide(true);
      });
      el.appendChild(actBtn);
    }

    /* gravity：'top' 平台 Toast.setGravity 语义（相机等底部被占用场景） */
    el.classList.toggle('md3-toast-top', opts.gravity === 'top');

    /* data-test 透传（既有应用 data-test 锚不改：driving dv-toast / radio rd-toast） */
    if (opts.testId) el.setAttribute('data-test', String(opts.testId));
    else el.removeAttribute('data-test');

    /* 强制回流重启动画：display 常驻（无重排开销），opacity 过渡靠 class 翻转 */
    void el.offsetWidth;
    el.classList.add('md3-toast-show');

    var dur = Number(opts.duration);
    if (!isFinite(dur) || dur <= 0) dur = DUR_SHORT;
    if (dur > DUR_MAX) dur = DUR_MAX;
    curOpts = opts;
    timer = setTimeout(function () { hide(false); }, dur);
    return el;
  }

  window.__mdToast = {
    show: show,
    hide: hide,
    DUR_SHORT: DUR_SHORT,
    DUR_LONG: DUR_LONG,
    el: function () { return el; } // 只读观测面
  };
})();
