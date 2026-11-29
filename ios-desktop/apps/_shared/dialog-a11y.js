/*! md3 dialog-a11y v1 —— #241 建议2 弹层三件套单源（R124 窗 · Job 2931605）
 *  三件套：①Esc 可关（栈式 topmost，后开先关）②焦点陷阱（Tab/Shift+Tab 在层内环循环）
 *  ③焦点恢复（open 簿记 opener，close 还原焦点至打开者）。
 *  设计约束：
 *  - IIFE 零依赖零新增全局外泄面：仅 window.__mdDialogA11y 一个登记面（#242 登记闸口径）；
 *  - 显式 open/close 簿记：跟随各应用既有开合函数接线（open(layer,{onClose}) / close(layer)），
 *    不劫持 DOM 原型、不做全局扫描（与 _shared/a11y.js v10.51 键盘自动增强分层零双写——
 *    本模块只管弹层生命周期，不补 tabindex/role 语义）；
 *  - 幂等：close 对未簿记层零副作用（Esc 已弹出后应用内 close 再调安全）；open 对已簿记层
 *    不重复压栈不覆盖原 opener；
 *  - 消费边界：keydown 捕获阶段仅当栈非空才消费 Escape/Tab——未接线应用（自带 Esc 处理的
 *    messages/translate/calendar 等）栈空零干扰，已开层内 Escape 阻断冒泡防「关弹层+关抽屉」
 *    双路径同帧（v11.50 keyboard-activate.js 交互后代不代触发同律）。
 *  首批接线（#241 建议2，弹层 DOM 在库但零 Escape 处理八家核查后七家实施）：
 *  game2048(#modal) / dice(#stats-screen·#settings-screen) / threes(四 modal) /
 *  stocks(#stockDetailOverlay) / camera(#mediaModal) / reminders(#task-modal·#group-modal) /
 *  safari(#menu)；phone 经复核无弹层 DOM 不适用（诚实留痕，交付帖披露）。
 */
(function () {
  'use strict';
  if (window.__mdDialogA11y) return; // 幂等装载（多脚本/重复引入防双簿记）
  var stack = []; // [{layer, onClose, opener}]，栈顶 = 最后打开

  function entryOf(layer) {
    for (var i = stack.length - 1; i >= 0; i--) {
      if (stack[i].layer === layer) return { entry: stack[i], index: i };
    }
    return null;
  }

  function isFocusable(el) {
    if (!el || el.disabled) return false;
    if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden')) return false;
    if (el.tagName === 'INPUT' && el.type === 'hidden') return false;
    return true;
  }

  /* 焦点候选：原生可聚焦 + 显式 tabindex/role 语义面（与 a11y.js 语义补齐层天然协同：
     其补的 role=button+tabindex=0 元素在本模块同样可入环） */
  function focusables(layer) {
    return Array.prototype.filter.call(
      layer.querySelectorAll(
        'button, [href], input, select, textarea, summary, [tabindex], [role="button"], [role="menuitem"], [role="switch"], [role="option"]'
      ),
      isFocusable
    );
  }

  function focusEl(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  /* open(layer, opts)：弹层打开时簿记。opts.onClose = 应用自己的关闭函数（Esc 路径回调）。
     自动聚焦层内首个可聚焦元素（读屏/键盘用户落点；应用显式 focus 在其后调用者自然胜出） */
  function open(layer, opts) {
    opts = opts || {};
    if (!layer || entryOf(layer)) return false; // 已簿记幂等
    var opener = document.activeElement;
    stack.push({
      layer: layer,
      onClose: typeof opts.onClose === 'function' ? opts.onClose : null,
      opener: opener && opener !== document.body ? opener : null
    });
    var f = focusables(layer);
    if (f.length) focusEl(f[0]);
    reportPBState(); // v11.57 返回门闸桥：簿记变化即同步宿主 canBack
    return true;
  }

  /* close(layer)：簿记出栈 + 焦点还原。不碰 DOM 显隐（应用自己的 classList 路径负责）。
     幂等：未簿记层返回 false 零副作用 */
  function close(layer) {
    var found = entryOf(layer);
    if (!found) return false;
    stack.splice(found.index, 1);
    focusEl(found.entry.opener && found.entry.opener.isConnected ? found.entry.opener : null);
    reportPBState(); // v11.57 返回门闸桥
    return true;
  }

  function topmost() { return stack.length ? stack[stack.length - 1] : null; }
  function size() { return stack.length; }

  /* v11.57 返回门闸桥：iframe 应用侧 PB 协议（与 apps/_shared/pb-nav.js 同一通道）——
     簿记 open/close 变化即上报 {type:'PB_STATE', canBack}（宿主 iframe-pb.js handlePBMessage
     记账）；宿主返回键（PB_TRIGGER_BACK，nav-bar sysBack）与边缘返回手势（PB_GESTURE
     end+commit，gestures.js 转发）消费顶层簿记层，与 Escape 链同一动作（后开先关）。
     接线应用零改动即得「返回先关弹层」——宿主仅在 canBack=true 时转发返回输入，
     根层（栈空）返回仍走原有缩窗关窗语义。
     srcdoc 模块应用（无 iframe 边界，window.parent === window）上报/监听自然静默跳过，
     其返回语义由宿主 module-back.js 注册表车道承接（既有）。 */
  function reportPBState() {
    // v11.57 OR 组合：同页若共存 PBNav（视图栈车道，photos/calendar），二者任一可返回即
    // canBack=true —— 避免双报告源互覆（dialog 关但视图栈仍在 → 不误报 false）
    var nav = false;
    try { nav = !!(window.PBNav && typeof window.PBNav.canBack === 'function' && window.PBNav.canBack()); } catch (e) { /* PBNav 缺席/异常静默 */ }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'PB_STATE', canBack: stack.length > 0 || nav }, '*');
      }
    } catch (e) { /* 宿主不可达静默（file:// 直开等） */ }
  }

  /* 弹出顶层簿记层：出栈 + 焦点还原 + 应用自身关闭函数（与 Escape 分支同一动作，
     v11.57 起两路收敛到本函数单一真源）。栈空幂等返回 false */
  function popBack() {
    var top = topmost();
    if (!top) return false;
    stack.pop();
    focusEl(top.opener && top.opener.isConnected ? top.opener : null);
    if (top.onClose) top.onClose();
    reportPBState();
    return true;
  }

  /* 消费回退转发：本模块簿记栈空但 PBNav 视图栈可弹时，返回输入转交 PBNav
     （同页双车道 photos/calendar 的完整返回序：先弹层后视图，末级交还宿主关窗） */
  function forwardToNav() {
    if (window.PBNav && typeof window.PBNav.pop === 'function') {
      try { window.PBNav.pop(); } catch (e) { /* PBNav 异常静默 */ }
    }
  }

  window.addEventListener('message', function (e) {
    if (window.parent !== window && e.source !== window.parent) return;
    var d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'PB_TRIGGER_BACK') { if (!popBack()) forwardToNav(); return; }
    if (d.type === 'PB_GESTURE' && d.phase === 'end' && d.commit) { if (!popBack()) forwardToNav(); }
  });

  document.addEventListener('keydown', function (e) {
    var top = topmost();
    if (!top) return; // 栈空零干扰（未接线应用自带 Escape 处理不受影响）
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      e.stopPropagation(); // 捕获阶段消费：防「Esc 关弹层」与壳层/应用其他 Esc 链路双路径同帧
      popBack(); // v11.57：与返回键/手势同动作（出栈+焦点还原+onClose），单一真源
      return;
    }
    if (e.key === 'Tab') {
      var list = focusables(top.layer);
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      var inside = top.layer.contains(active);
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        focusEl(last);
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        focusEl(first);
      }
    }
  }, true);

  window.__mdDialogA11y = { open: open, close: close, topmost: topmost, size: size, popBack: popBack, _stack: stack };
})();
