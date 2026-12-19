export const ANIMATION_PAGE_SCRIPT=`
          // \u52A8\u753B\u4E0E\u52A8\u6548\u9875\uFF1A\u9884\u8BBE\u5361\u7247\u6E32\u67D3 + \u9009\u62E9\u70ED\u5207\u6362\uFF08window.__animPresets \u7531 app-window.js \u6865\u63A5\uFF09
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var listEl = null;
            var unlockListEl = null;

            var UNLOCK_STYLES = [
              {
                id: 'rows',
                name: '\u6574\u6392\u98DE\u5165',
                desc: '\u590D\u523B SpringBoard IconFlyIn\uFF1A\u56FE\u6807\u81EA\u5C4F\u5E55\u5E95\u7F18\u8D77\u98DE\uFF0C\u5E95\u6392\u5148\u884C\u3001\u9010\u6392\u5411\u4E0A\u7EED\u63A5\uFF0C\u53D7\u63A7\u8FC7\u51B2\u540E\u81EA\u7136\u843D\u4F4D'
              },
              {
                id: 'android',
                name: 'Android \u6D9F\u6F2A\u6269\u6563',
                desc: '\u590D\u523B Material You \u89E3\u9501\u6D9F\u6F2A\uFF1A\u4EE5\u5C4F\u5E55\u4E2D\u5FC3\u4E3A\u6CE2\u6E90\uFF0C\u5149\u73AF\u5411\u5916\u6269\u6563\uFF0C\u56FE\u6807\u968F\u6CE2\u524D\u7531\u5185\u5411\u5916\u5F39\u6027\u6D6E\u73B0'
              }
            ];

            function render() {
              listEl = document.getElementById('animPresetList');
              if (listEl && window.__animPresets) {
                var cur = window.__animPresets.currentId();
                listEl.innerHTML = window.__animPresets.list.map(function(p) {
                  var active = p.id === cur;
                  return '<div class="anim-preset-card" data-preset-id="' + p.id + '" role="button" tabindex="0" aria-label="\u52A8\u753B\u66F2\u7EBF ' + p.name + '"' +
                    ' style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
                    'background:var(--md-surface-container,#232529);border:1.5px solid ' + (active ? 'hsl(var(--md-h,215) 85% 60%)' : 'transparent') + ';' +
                    'box-shadow:' + (active ? '0 0 0 1px hsl(var(--md-h,215) 85% 60% / .35), 0 4px 14px hsl(var(--md-h,215) 85% 45% / .18)' : 'none') + ';">' +
                    '<div style="width:42px;height:42px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;font-size:22px;' +
                    'background:' + (active ? 'hsl(var(--md-h,215) 80% 55% / .22)' : 'var(--md-surface-container-high,#2f3136)') + ';">' + p.emoji + '</div>' +
                    '<div style="flex:1;min-width:0;">' +
                    '<div style="font-size:15px;font-weight:600;color:var(--md-on-surface);display:flex;align-items:center;gap:8px;">' + p.name +
                    (active ? '<span style="font-size:11px;font-weight:600;color:hsl(var(--md-h,215) 85% 65%);background:hsl(var(--md-h,215) 80% 55% / .16);padding:2px 8px;border-radius:999px;">\u5F53\u524D</span>' : '') +
                    '</div>' +
                    '<div style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">' + p.desc + '</div>' +
                    '</div>' +
                    (active ? '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:hsl(var(--md-h,215) 85% 60%);flex:none;" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>' : '') +
                    '</div>';
                }).join('');
              }

              unlockListEl = document.getElementById('unlockAnimList');
              if (unlockListEl) {
                var curUnlock = (window.__getUnlockAnimStyle ? window.__getUnlockAnimStyle() : localStorage.getItem('aosp-desktop:unlock-anim-style')) || 'rows';
                var prevDots = '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>';
                unlockListEl.innerHTML = UNLOCK_STYLES.map(function(s) {
                  var active = s.id === curUnlock;
                  return '<div class="unlock-style-card" data-style-id="' + s.id + '" role="button" tabindex="0" aria-label="\u89E3\u9501\u52A8\u6548 ' + s.name + '"' +
                    ' style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
                    'background:var(--md-surface-container,#232529);border:1.5px solid ' + (active ? 'hsl(var(--md-h,215) 85% 60%)' : 'transparent') + ';' +
                    'box-shadow:' + (active ? '0 0 0 1px hsl(var(--md-h,215) 85% 60% / .35), 0 4px 14px hsl(var(--md-h,215) 85% 45% / .18)' : 'none') + ';">' +
                    '<div class="unlock-prev" aria-hidden="true">' + prevDots + '</div>' +
                    '<div style="flex:1;min-width:0;">' +
                    '<div style="font-size:15px;font-weight:600;color:var(--md-on-surface);display:flex;align-items:center;gap:8px;">' + s.name +
                    (active ? '<span style="font-size:11px;font-weight:600;color:hsl(var(--md-h,215) 85% 65%);background:hsl(var(--md-h,215) 80% 55% / .16);padding:2px 8px;border-radius:999px;">\u5F53\u524D</span>' : '') +
                    '</div>' +
                    '<div style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">' + s.desc + '</div>' +
                    '</div>' +
                    (active ? '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:hsl(var(--md-h,215) 85% 60%);flex:none;" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>' : '') +
                    '</div>';
                }).join('');
                // v7.13\uFF1A\u5F53\u524D\u9009\u4E2D\u5361\u81EA\u52A8\u64AD\u4E00\u6B21\u5FAE\u7F29\u9884\u6F14\uFF0C\u76F4\u89C2\u5C55\u793A\u5F53\u524D\u52A8\u6548\u6A21\u5F0F
                replayUnlockPreview(curUnlock);
              }
            }

            /** v7.13\uFF1A\u91CD\u64AD\u6307\u5B9A\u98CE\u683C\u5361\u7247\u7684\u5FAE\u7F29\u9884\u6F14\uFF08\u7C7B\u540D\u590D\u4F4D + \u5F3A\u5236 reflow + \u91CD\u65B0\u6302\u7C7B\uFF09 */
            function replayUnlockPreview(styleId) {
              if (!unlockListEl) return;
              var prev = unlockListEl.querySelector('.unlock-style-card[data-style-id="' + styleId + '"] .unlock-prev');
              if (!prev) return;
              prev.classList.remove('play-aosp', 'play-android');
              void prev.offsetWidth;
              prev.classList.add(styleId === 'android' ? 'play-android' : 'play-aosp');
            }

            function pick(id) {
              if (window.__animPresets && typeof window.__animPresets.apply === 'function') {
                window.__animPresets.apply(id);
                if (window.showSystemToast) window.showSystemToast('\u52A8\u753B\u66F2\u7EBF\u5DF2\u5207\u6362\uFF1A' + window.__animPresets.currentName());
                render();
              }
            }

            function pickUnlock(styleId) {
              if (window.__setUnlockAnimStyle) {
                window.__setUnlockAnimStyle(styleId);
              } else {
                try { localStorage.setItem('aosp-desktop:unlock-anim-style', styleId); } catch (e) {}
              }
              var styleName = styleId === 'android' ? 'Android \u6D9F\u6F2A\u6269\u6563' : '\u6574\u6392\u98DE\u5165';
              if (window.showSystemToast) window.showSystemToast('\u89E3\u9501\u52A8\u6548\u5DF2\u5207\u6362\uFF1A' + styleName);
              render(); // render \u5185\u4F1A\u91CD\u64AD\u65B0\u9009\u4E2D\u5361\u7684\u5FAE\u7F29\u9884\u6F14
            }

            bindDoc('settings', 'click', function(e) {
              var card = e.target && e.target.closest && e.target.closest('.anim-preset-card');
              if (card && card.isConnected) pick(card.dataset.presetId);
              var uCard = e.target && e.target.closest && e.target.closest('.unlock-style-card');
              if (uCard && uCard.isConnected) pickUnlock(uCard.dataset.styleId);
              // v7.13\uFF1A\u7ACB\u5373\u9501\u5C4F\u4F53\u9A8C \u2014\u2014 \u56DE\u684C\u9762\uFF08\u82E5\u5728\u524D\u53F0\u5E94\u7528\uFF09\u540E\u81EA\u52A8\u4E0A\u9501
              var tryBtn = e.target && e.target.closest ? e.target.closest('#unlockTryBtn') : null;
              if (tryBtn && tryBtn.isConnected && window.__tryUnlockAnim) window.__tryUnlockAnim();
            });

            bindDoc('settings', 'keydown', function(e) {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              var card = e.target && e.target.closest && e.target.closest('.anim-preset-card');
              if (card && card.isConnected) { e.preventDefault(); pick(card.dataset.presetId); }
              var uCard = e.target && e.target.closest && e.target.closest('.unlock-style-card');
              if (uCard && uCard.isConnected) { e.preventDefault(); pickUnlock(uCard.dataset.styleId); }
            });

            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 10) render();
            });
            render();
          })();
        `;
