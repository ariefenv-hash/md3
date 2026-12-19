export const BACKGROUND_PAGE_SCRIPT=`
          // \u540E\u53F0\u4E0E\u591A\u4EFB\u52A1\u9875\uFF1A\u8FD0\u884C\u7B56\u7565\u5361\u7247\u6E32\u67D3 + \u70ED\u5207\u6362\uFF08window.__bgFreeze \u7531 bg-freeze.js \u6865\u63A5\uFF09
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var MODES = [
              { id: 'freeze', name: '\u667A\u80FD\u51BB\u7ED3', emoji: '\u{1F9CA}', badge: '\u9ED8\u8BA4 \xB7 \u63A8\u8350',
                desc: '\u4EC5\u524D\u53F0\u5E94\u7528\u3001\u521A\u88AB\u63A8\u5230\u540E\u53F0\u7684\u5E94\u7528\u4E0E\u5206\u5C4F\u5BF9\u4FDD\u6301\u5B9E\u65F6\u8FD0\u884C\uFF0C\u5176\u4F59\u540E\u53F0\u4EFB\u52A1\u6574\u4F53\u51BB\u7ED3 \u2014\u2014 \u5FC3\u8DF3\u5B9A\u65F6\u5668\u3001CSS \u52A8\u753B\u3001rAF \u5168\u90E8\u6682\u505C\uFF0C\u76F4\u5230\u518D\u6B21\u56DE\u5230\u524D\u53F0\u3002' },
              { id: 'live', name: '\u5168\u90E8\u5B9E\u65F6', emoji: '\u{1F534}', badge: '\u7ECF\u5178\u65B9\u6848',
                desc: '\u6240\u6709\u540E\u53F0\u5B9E\u4F8B\u7167\u5E38\u8FD0\u884C\u3001\u9884\u89C8\u5B9E\u65F6\u5237\u65B0\uFF1B\u5F00\u9500\u66F4\u9AD8\uFF0C\u957F\u65F6\u95F4\u4F7F\u7528\u5EFA\u8BAE\u914D\u5408\u5145\u7535\u4F7F\u7528\u3002' },
            ];
            function render() {
              var listEl = document.getElementById('bgModeList');
              if (!listEl || !window.__bgFreeze) return;
              var cur = window.__bgFreeze.mode();
              listEl.innerHTML = MODES.map(function(m) {
                var active = m.id === cur;
                return '<div class="bg-mode-card" data-mode-id="' + m.id + '" role="button" tabindex="0" aria-label="\u540E\u53F0\u7B56\u7565 ' + m.name + '"' +
                  ' style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
                  'background:var(--md-surface-container,#232529);border:1.5px solid ' + (active ? 'hsl(var(--md-h,215) 85% 60%)' : 'transparent') + ';' +
                  'box-shadow:' + (active ? '0 0 0 1px hsl(var(--md-h,215) 85% 60% / .35), 0 4px 14px hsl(var(--md-h,215) 85% 45% / .18)' : 'none') + ';">' +
                  '<div style="width:42px;height:42px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;font-size:22px;' +
                  'background:' + (active ? 'hsl(var(--md-h,215) 80% 55% / .22)' : 'var(--md-surface-container-high,#2f3136)') + ';">' + m.emoji + '</div>' +
                  '<div style="flex:1;min-width:0;">' +
                  '<div style="font-size:15px;font-weight:600;color:var(--md-on-surface);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + m.name +
                  '<span style="font-size:10px;font-weight:600;color:' + (active ? 'hsl(var(--md-h,215) 85% 65%)' : 'var(--md-on-surface-variant,#9a9b9e)') + ';background:rgba(255,255,255,0.07);padding:2px 8px;border-radius:999px;">' + m.badge + '</span>' +
                  (active ? '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:hsl(var(--md-h,215) 85% 60%);flex:none;" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>' : '') +
                  '</div>' +
                  '<div style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">' + m.desc + '</div>' +
                  '</div>' +
                  '</div>';
              }).join('');
            }
            function pick(id) {
              if (window.__bgFreeze && typeof window.__bgFreeze.setMode === 'function') {
                window.__bgFreeze.setMode(id);
                if (window.showSystemToast) window.showSystemToast('\u540E\u53F0\u7B56\u7565\u5DF2\u5207\u6362\uFF1A' + window.__bgFreeze.modeName());
                render();
              }
            }
            bindDoc('settings', 'click', function(e) {
              var card = e.target && e.target.closest && e.target.closest('.bg-mode-card');
              if (card && card.isConnected) pick(card.dataset.modeId);
            });
            bindDoc('settings', 'keydown', function(e) {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              var card = e.target && e.target.closest && e.target.closest('.bg-mode-card');
              if (card && card.isConnected) { e.preventDefault(); pick(card.dataset.modeId); }
            });
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 11) render();
            });
            render();
          })();
        `;
