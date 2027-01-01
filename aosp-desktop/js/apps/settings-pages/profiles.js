// ==================== settings-pages/profiles.js — 多模式页：档案卡片渲染（PROFILES_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + PROFILES_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const PROFILES_PAGE_SCRIPT = `
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var box = document.getElementById('profileCardsBox');
            if (!box) return;
            function render() {
              var P = window.__profiles;
              if (!box || !P) return;
              var list = P.list();
              box.innerHTML = '';
              list.forEach(function(p) {
                var card = document.createElement('div');
                card.className = 'md3-card';
                card.style.cssText = 'display:flex;align-items:center;gap:14px;padding:16px 18px;margin-bottom:12px;cursor:pointer;' + (p.active ? 'border:1.5px solid hsl(' + (p.hue || 215) + ' 70% 55%);' : '');
                card.innerHTML =
                  '<div style="width:44px;height:44px;border-radius:14px;flex-shrink:0;background:hsl(' + (p.hue || 215) + ' 75% 40%);display:flex;align-items:center;justify-content:center;color:var(--md-on-primary,#fff);font-size:18px;font-weight:var(--md-typescale-title-medium-weight);">' + (p.name || '?').charAt(0) + '</div>' +
                  '<div style="flex:1;"><div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#e2e2e9);">' + p.name + '模式</div>' +
                  '<div style="font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:2px;">主题色相 ' + (p.hue || 215) + '°</div></div>' +
                  (p.active
                    ? '<span style="font-size:12px;font-weight:var(--md-typescale-title-medium-weight);color:hsl(' + (p.hue || 215) + ' 80% 65%);">当前使用</span>'
                    : '<span style="font-size:var(--md-typescale-body-small-size);color:var(--md-on-surface-variant,#9a9b9e);">点按切换</span>');
                card.addEventListener('click', function() {
                  if (p.active || P.isSwitching && P.isSwitching()) return;
                  P.switchTo(p.id);
                  setTimeout(render, 700);
                });
                box.appendChild(card);
              });
            }
            render();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 9) render();
            });
          })();
        `;
