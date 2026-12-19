export const PANELS_MODE_PAGE_SCRIPT=`
          // v10.37 #220 \u2460\uFF1A\u9762\u677F\u6A21\u5F0F\u8BBE\u7F6E\u9879\uFF08R118 \u5B9E\u4F8B C\uFF09\u3002\u771F\u6E90 = dual-shade.js
          // setShadeMode/getShadeMode\uFF08window.__dualShade \u6865\uFF0C__navBar \u540C\u6B3E\u60EF\u4F8B\uFF09\uFF1B
          // \u5B58\u50A8\u590D\u7528\u65E2\u6709 'android17:shadeMode' \u952E\uFF08#178 \u4E0D\u65B0\u5EFA\u952E\uFF09\uFF1B
          // md3-shade-mode-changed \u4E8B\u4EF6\u53CC\u5411\u540C\u6B65\uFF08Panels \u5F39\u5C42/URL \u53C2\u6570\u6539\u52A8\u5373\u65F6\u56DE\u663E\uFF09\uFF1B
          // radio \u884C\u590D\u7528\u9875 12 uiv-nav-radio \u65E2\u6709\u7EC4\u4EF6\uFF08#227 \u843D\u5730\u540E\u540C\u6E90\u514D\u518D\u6539\uFF09\u3002
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var MODES = [
              { id: 'dual', name: 'Separate', desc: '\u5206\u5BB6\u6D6E\u677F' },
              { id: 'classic', name: 'Combined (classic)', desc: '\u5355\u680F\u5408\u4E00' }
            ];
            function curMode() {
              if (window.__dualShade && window.__dualShade.getShadeMode) return window.__dualShade.getShadeMode();
              try { var m = localStorage.getItem('android17:shadeMode'); if (m === 'dual' || m === 'classic') return m; } catch (e) {}
              return 'dual'; // config_dualShadeEnabledByDefault=true\uFF08\u6865\u7F3A\u5931\u65F6\u56DE\u843D\u51FA\u5382\u9ED8\u8BA4\uFF09
            }
            function render() {
              var listEl = document.getElementById('shadeModeList');
              if (!listEl) return;
              var cur = curMode();
              listEl.innerHTML = MODES.map(function(s) {
                var active = s.id === cur;
                return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-shademode-id="' + s.id + '" role="button" tabindex="0" aria-label="\u9762\u677F\u6A21\u5F0F ' + s.name + '">' +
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
