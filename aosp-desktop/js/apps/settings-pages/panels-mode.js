// ==================== settings-pages/panels-mode.js — 通知页：面板模式设置项（dual-shade 真源）（PANELS_MODE_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + PANELS_MODE_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const PANELS_MODE_PAGE_SCRIPT = `
          // v10.37 #220 ①：面板模式设置项（R118 实例 C）。真源 = dual-shade.js
          // setShadeMode/getShadeMode（window.__dualShade 桥，__navBar 同款惯例）；
          // 存储复用既有 'android17:shadeMode' 键（#178 不新建键）；
          // md3-shade-mode-changed 事件双向同步（Panels 弹层/URL 参数改动即时回显）；
          // radio 行复用页 12 uiv-nav-radio 既有组件（#227 落地后同源免再改）。
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var MODES = [
              { id: 'dual', name: 'Separate', desc: '分家浮板' },
              { id: 'classic', name: 'Combined (classic)', desc: '单栏合一' }
            ];
            function curMode() {
              if (window.__dualShade && window.__dualShade.getShadeMode) return window.__dualShade.getShadeMode();
              try { var m = localStorage.getItem('android17:shadeMode'); if (m === 'dual' || m === 'classic') return m; } catch (e) {}
              return 'dual'; // config_dualShadeEnabledByDefault=true（桥缺失时回落出厂默认）
            }
            function render() {
              var listEl = document.getElementById('shadeModeList');
              if (!listEl) return;
              var cur = curMode();
              listEl.innerHTML = MODES.map(function(s) {
                var active = s.id === cur;
                return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-shademode-id="' + s.id + '" role="button" tabindex="0" aria-label="面板模式 ' + s.name + '">' +
                  '<input class="uiv-nav-radio-input" type="radio" name="shade-mode-panel" value="' + s.id + '"' + (active ? ' checked' : '') + ' />' +
                  '<span class="uiv-nav-radio-text">' + s.name + '</span>' +
                  '</label>';
              }).join('');
            }
            bindDoc('settings', 'click', function(e) {
              var chip = e.target && e.target.closest && e.target.closest('[data-shademode-id]');
              if (chip && chip.isConnected && window.__dualShade && window.__dualShade.setShadeMode) {
                window.__dualShade.setShadeMode(chip.dataset.shademodeId);
                render();
              }
            });
            bindDoc('settings', 'keydown', function(e) {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              var card = e.target && e.target.closest && e.target.closest('[data-shademode-id]');
              if (card && card.isConnected) { e.preventDefault(); card.click(); }
            });
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 19) render();
            });
            bindDoc('settings', 'md3-shade-mode-changed', function(e) {
              if (e.detail && e.detail.mode) render();
            });
            render();
          })();
        `;
