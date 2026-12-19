export const NAVBAR_PAGE_SCRIPT=`
          // \u7CFB\u7EDF\u5BFC\u822A\u9875\uFF1A\u65B9\u5F0F\u5F00\u5173 + \u4F4D\u7F6E\u4E09\u6863\uFF08window.__navBar \u7531 nav-bar.js \u6865\u63A5\uFF09
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            /* \u77E2\u91CF\u56FE\u6807\uFF08v11.50 #88 \u8DEF\u7EBF A\uFF1A\u4E0E nav-bar.js \u540C\u6E90\u2014\u2014AOSP ic_sysbar_*.xml
               \u6743\u5A01 pathData \u9010\u5B57\uFF0CviewBox 20 \xB7 fill currentColor \u5B9E\u5FC3\uFF0Cstroke \u7EBF\u7A3F\u9000\u5F79\uFF09 */
            function navIcon(key, size) {
              var P = {
                back: '<path d="M15.5417 1.66669C15.1833 1.66669 14.8417 1.76669 14.5333 1.94169L3.21667 8.74169C2.775 9.00002 2.5 9.48335 2.5 10C2.5 10.5167 2.775 11 3.21667 11.2584L14.5333 18.05C14.8417 18.2334 15.1833 18.325 15.5417 18.325C16.625 18.325 17.5 17.45 17.5 16.3667V3.62502C17.5 2.54169 16.625 1.66669 15.5417 1.66669Z"/>',
                home: '<path d="M10.0001 18.3334C5.40008 18.3334 1.66675 14.6 1.66675 10C1.66675 5.40002 5.40008 1.66669 10.0001 1.66669C14.6001 1.66669 18.3334 5.40002 18.3334 10C18.3334 14.6 14.6001 18.3334 10.0001 18.3334Z"/>',
                recents: '<path d="M4.47634 2.5H15.5241C16.6164 2.5 17.5002 3.38382 17.5002 4.4761V15.5239C17.5002 16.6162 16.6164 17.5 15.5241 17.5H4.47634C3.38407 17.5 2.50024 16.6162 2.50024 15.5239V4.4761C2.50024 3.38382 3.38407 2.5 4.47634 2.5Z"/>'
              };
              return '<svg viewBox="0 0 20 20" width="' + size + '" height="' + size + '" aria-hidden="true" style="display:block">' +
                '<g fill="currentColor">' + P[key] + '</g></svg>';
            }
            var MODES = [
              { id: 'gesture', name: '\u624B\u52BF\u5BFC\u822A', badge: '\u9ED8\u8BA4',
                icon: '<svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true" style="display:block">' +
                  '<path d="M24 41V9M13.5 19.5 24 9l10.5 10.5" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                desc: '\u5E95\u90E8\u4E0A\u6ED1\u5173\u95ED\u5E94\u7528 / \u5524\u51FA\u591A\u4EFB\u52A1\u3001\u4E24\u4FA7\u8FB9\u7F18\u6ED1\u52A8\u8FD4\u56DE\uFF1B\u6C89\u6D78\u5168\u5C4F\u65E0\u6309\u952E\u3002' },
              { id: 'three', name: '\u4E09\u952E\u5BFC\u822A', badge: '\u878D\u5408\u6A21\u5F0F',
                icon: '<span style="display:flex;align-items:center;gap:4px;">' +
                  navIcon('back', 14) + navIcon('home', 14) + navIcon('recents', 14) + '</span>',
                desc: '\u65B0\u77E2\u91CF\u4E09\u952E\u60AC\u6D6E\u5E95\u90E8\uFF1B\u624B\u52BF\u4F9D\u65E7\u53EF\u7528 \u2014\u2014 \u957F\u6309\u4E3B\u5C4F\u952E 1 \u79D2\u53EF\u5DE6\u53F3\u62D6\u52A8\u6574\u6761\u5BFC\u822A\u680F\u3002' },
            ];
            var POS = [
              { id: 'left', name: '\u5C45\u5DE6' },
              { id: 'center', name: '\u5C45\u4E2D' },
              { id: 'right', name: '\u5C45\u53F3' },
            ];
            function render() {
              var listEl = document.getElementById('navModeList');
              var posSection = document.getElementById('navPosSection');
              var posList = document.getElementById('navPosList');
              /* v11.50 #112\uFF1A\u97F3\u91CF\u9762\u677F\u4FA7\u504F\u597D\u6E32\u67D3\uFF08\u72EC\u7ACB\u4E8E\u4E09\u952E\u5BFC\u822A\u5F00\u5173\u2014\u2014\u9762\u677F\u4E0D\u4F9D\u8D56\u5BFC\u822A\u680F\u5F62\u6001\uFF1B
                 uiv radio \u540C\u6784\uFF1B\u6301\u4E45\u5316\u952E = aosp/volume-position.js VOLUME_SIDE_STORE_KEY\uFF09 */
              var vsideList = document.getElementById('navVolSideList');
              if (vsideList) {
                var vscur = 'right';
                try { vscur = localStorage.getItem('aosp-desktop:volume-side') || 'right'; } catch (e2) {}
                var VSIDES = [
                  { id: 'right', name: '\u53F3\u4FA7\uFF08\u9ED8\u8BA4\uFF09' },
                  { id: 'left', name: '\u5DE6\u4FA7' }
                ];
                vsideList.innerHTML = VSIDES.map(function(s) {
                  var active = s.id === vscur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-vside-id="' + s.id + '" role="button" tabindex="0" aria-label="\u97F3\u91CF\u9762\u677F\u4FA7 ' + s.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-vside" value="' + s.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + s.name + '</span>' +
                    '</label>';
                }).join('');
              }
              if (!listEl || !window.__navBar) return;
              var enabled = window.__navBar.enabled();
              listEl.innerHTML = MODES.map(function(m) {
                var active = (m.id === 'three') === enabled;
                return '<div class="nav-mode-card" data-mode-id="' + m.id + '" role="button" tabindex="0" aria-label="\u5BFC\u822A\u65B9\u5F0F ' + m.name + '"' +
                  ' style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
                  'background:var(--md-surface-container,#232529);border:1.5px solid ' + (active ? 'hsl(var(--md-h,215) 85% 60%)' : 'transparent') + ';' +
                  'box-shadow:' + (active ? '0 0 0 1px hsl(var(--md-h,215) 85% 60% / .35), 0 4px 14px hsl(var(--md-h,215) 85% 45% / .18)' : 'none') + ';">' +
                  '<div style="width:42px;height:42px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;' +
                  'color:' + (active ? 'hsl(var(--md-h,215) 85% 72%)' : 'var(--md-on-surface-variant,#9a9b9e)') + ';' +
                  'background:' + (active ? 'hsl(var(--md-h,215) 80% 55% / .22)' : 'var(--md-surface-container-high,#2f3136)') + ';">' + m.icon + '</div>' +
                  '<div style="flex:1;min-width:0;">' +
                  '<div style="font-size:15px;font-weight:600;color:var(--md-on-surface);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + m.name +
                  '<span style="font-size:10px;font-weight:600;color:' + (active ? 'hsl(var(--md-h,215) 85% 65%)' : 'var(--md-on-surface-variant,#9a9b9e)') + ';background:rgba(255,255,255,0.07);padding:2px 8px;border-radius:999px;">' + m.badge + '</span>' +
                  (active ? '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:hsl(var(--md-h,215) 85% 60%);flex:none;" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>' : '') +
                  '</div>' +
                  '<div style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">' + m.desc + '</div>' +
                  '</div>' +
                  '</div>';
              }).join('');
              if (posSection) posSection.style.display = enabled ? 'block' : 'none';
              if (enabled && posList) {
                var cur = window.__navBar.pos();
                /* Uiverse \u7F1D\u5408\uFF1A\u62DF\u7269\u7269\u7406\u5355\u9009\u7EC4\uFF08\u6E90\uFF1Auiverse.io/m1her/splendid-rat-12\uFF0CMIT\uFF09
                   \u6539\u9020\uFF1A\u7C7B\u540D uiv-nav-radio- \u524D\u7F00\uFF1B\u9009\u4E2D\u6001\u7528\u7C7B\u9A71\u52A8\uFF08\u4E0D\u7528 :has\uFF0C\u517C\u5BB9\u6027\u66F4\u7A33\uFF09\uFF1B
                   \u8272\u503C\u63A5 --md-h \u52A8\u6001\u4EE4\u724C\uFF0C\u660E\u6697\u53CC\u6A21\u5F0F\u6837\u5F0F\u89C1 pixel-features.css \u672B\u5C3E */
                posList.innerHTML = POS.map(function(p) {
                  var active = p.id === cur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-pos-id="' + p.id + '" role="button" tabindex="0" aria-label="\u4E09\u952E\u680F\u4F4D\u7F6E ' + p.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-pos" value="' + p.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + p.name + '</span>' +
                    '</label>';
                }).join('');
              }
              /* v9.94 #107\uFF1A\u5BFC\u822A\u680F\u9644\u52A0\u97F3\u91CF\u952E\u4E09\u6001\uFF08aosp/navbar-volume-keys.js \u5224\u5B9A\u8868\uFF1B
                 \u5355\u9009\u7EC4\u540C\u6B3E uiv \u8303\u5F0F\u96F6\u65B0\u6837\u5F0F\u5757\uFF09 */
              var vkeysSection = document.getElementById('navVkeysSection');
              var vkeysList = document.getElementById('navVkeysList');
              if (vkeysSection) vkeysSection.style.display = enabled ? 'block' : 'none';
              if (enabled && vkeysList && window.__navBar.volumeKeys) {
                var vcur = window.__navBar.volumeKeys();
                var VMODES = [
                  { id: 'default', name: '\u9ED8\u8BA4\uFF08\u79FB\u52A8\u7AEF\u663E\u793A\uFF09' },
                  { id: 'on', name: '\u5F00\u542F' },
                  { id: 'off', name: '\u5173\u95ED' }
                ];
                vkeysList.innerHTML = VMODES.map(function(m) {
                  var active = m.id === vcur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-vkey-id="' + m.id + '" role="button" tabindex="0" aria-label="\u5BFC\u822A\u680F\u9644\u52A0\u97F3\u91CF\u952E ' + m.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-vkeys" value="' + m.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + m.name + '</span>' +
                    '</label>';
                }).join('');
              }
            }
            bindDoc('settings', 'click', function(e) {
              var modeCard = e.target && e.target.closest && e.target.closest('.nav-mode-card');
              if (modeCard && modeCard.isConnected && window.__navBar) {
                window.__navBar.setEnabled(modeCard.dataset.modeId === 'three');
                render();
                return;
              }
              var posChip = e.target && e.target.closest && e.target.closest('.uiv-nav-radio-label');
              if (posChip && posChip.isConnected && posChip.dataset.posId && window.__navBar) {
                window.__navBar.setPos(posChip.dataset.posId);
                render();
                return;
              }
              /* v9.94 #107\uFF1A\u9644\u52A0\u97F3\u91CF\u952E\u4E09\u6001\u5207\u6362\uFF08posId/vkeyId \u53CC dataset \u533A\u5206\u4E24\u7EC4\u5355\u9009\uFF09 */
              var vkeyChip = e.target && e.target.closest && e.target.closest('[data-vkey-id]');
              if (vkeyChip && vkeyChip.isConnected && window.__navBar.setVolumeKeys) {
                window.__navBar.setVolumeKeys(vkeyChip.dataset.vkeyId);
                render();
                return;
              }
              /* v11.50 #112\uFF1A\u97F3\u91CF\u9762\u677F\u4FA7\u5207\u6362\u2014\u2014\u5199\u771F\u6E90 + volume-side-changed \u4E8B\u4EF6
                 \uFF08volume-dialog \u53EF\u89C1\u671F\u5373\u65F6\u91CD\u5224\u843D\u4F4D\uFF1Bnavbar-changed \u540C\u6784\u60EF\u4F8B\uFF09 */
              var vsideChip = e.target && e.target.closest && e.target.closest('[data-vside-id]');
              if (vsideChip && vsideChip.isConnected) {
                try { localStorage.setItem('aosp-desktop:volume-side', vsideChip.dataset.vsideId); } catch (e3) {}
                window.dispatchEvent(new CustomEvent('volume-side-changed', { detail: { side: vsideChip.dataset.vsideId } }));
                render();
              }
            });
            bindDoc('settings', 'keydown', function(e) {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              var card = e.target && e.target.closest && (e.target.closest('.nav-mode-card') || e.target.closest('.uiv-nav-radio-label'));
              if (card && card.isConnected) { e.preventDefault(); card.click(); }
            });
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 12) render();
            });
            render();
          })();
        `;
