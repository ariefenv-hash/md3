// ==================== 9.3 Gastown → md3 宿主适配层（P3 样式统一独立车道） ====================
// 只做两件真实接线，不碰 9.3 还原基准（core / app.mjs / index.html 几何与字体轴矩阵）：
//   ① pressRipple：导航按压联动（与全库形态语言同款命名，D 形态锚真身）
//   ② __system.notify：闹钟响铃层出现时走宿主 SDK 通知（C 真实调用，非注释命中）
// 零定时器、零 innerHTML、零网络请求；DOM 变化用 MutationObserver 观察，不重建任何结构。

const app = document.getElementById('g93App');
if (app) {
  // ---------- ① 形态语言：pressRipple 邻项让位（tile-bounce 同构轻量版） ----------
  const nav = document.getElementById('g93Nav');
  const pressRipple = (target) => {
    if (!nav) return;
    const items = [].slice.call(nav.querySelectorAll('.nav-item'));
    const idx = items.indexOf(target);
    if (idx < 0) return;
    items.forEach((el, i) => {
      const d = Math.abs(i - idx);
      el.style.transform = d === 1 ? 'scale(.96)' : '';
      el.style.opacity = d > 1 ? '1' : '';
    });
  };
  const releaseRipple = () => {
    if (!nav) return;
    [].slice.call(nav.querySelectorAll('.nav-item')).forEach((el) => {
      el.style.transform = '';
      el.style.opacity = '';
    });
  };
  if (nav) {
    nav.addEventListener('pointerdown', (e) => {
      const t = e.target && e.target.closest ? e.target.closest('.nav-item') : null;
      if (t) pressRipple(t);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => nav.addEventListener(ev, releaseRipple));
  }

  // ---------- ② 宿主 SDK：响铃层出现即发通知（闹钟语义的 heads-up） ----------
  const ring = document.getElementById('g93RingLayer');
  if (ring) {
    let lastNotified = false;
    const syncRing = () => {
      const showing = !ring.hidden;
      if (showing && !lastNotified) {
        try {
          window.__system && window.__system.notify && window.__system.notify({
            title: document.getElementById('g93RingLabel')?.textContent || '闹钟',
            body: document.getElementById('g93RingSub')?.textContent || '闹钟响铃',
            tag: 'deskclock93-ring',
          });
        } catch (e) { /* SDK 缺失/被冻结时不干扰本体 */ }
      }
      lastNotified = showing;
    };
    new MutationObserver(syncRing).observe(ring, { attributes: true, attributeFilter: ['hidden'] });
    syncRing();
  }
}
