export const NETWORK_PAGE_SCRIPT=`
          // v7.99 #10 \u4E8C\u671F\uFF1A\u4E92\u8054\u7F51\u6458\u8981\uFF08InternetPreferenceControllerV2 \u8BED\u4E49\uFF09+ \u98DE\u884C\u6A21\u5F0F
          // \u5F00\u5173\uFF08AirplaneModePreferenceController \u8BED\u4E49\uFF09\u2014\u2014\u5355\u4E00\u771F\u6E90 window.__qsTileState
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            function refresh() {
              var sub = document.getElementById('netInternetSub');
              if (sub && window.__qsTileState) {
                var tile = window.__qsTileState.tile('internet');
                sub.textContent = (tile && tile.active) ? (tile.sub || '\u5DF2\u8FDE\u63A5') : '\u5DF2\u5173\u95ED';
              }
              var sw = document.getElementById('netAirplaneToggle');
              if (sw && window.__qsTileState) (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(sw, window.__qsTileState.get('aeroplane')); // #70
            }
            function bind() {
              var sw = document.getElementById('netAirplaneToggle');
              if (sw && !sw.dataset.v799Bound) {
                sw.dataset.v799Bound = '1';
                sw.addEventListener('change', function() {
                  var on = !!sw.checked;
                  if (window.__qsTileState) window.__qsTileState.sync('aeroplane', { active: on });
                  if (window.__qsToast) window.__qsToast(on ? '\u98DE\u884C\u6A21\u5F0F\u5DF2\u5F00\u542F' : '\u98DE\u884C\u6A21\u5F0F\u5DF2\u5173\u95ED');
                });
              }
            }
            refresh(); bind();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 17) { refresh(); bind(); }
            });
          })();
        `;
