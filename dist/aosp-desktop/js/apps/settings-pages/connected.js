export const CONNECTED_PAGE_SCRIPT=`
          // v8.00 #10 \u4E09\u671F\uFF1A\u84DD\u7259\u5355\u4E00\u771F\u6E90\u63A5\u7EBF\uFF08AddDevicePreferenceController /
          // DiscoverableFooterPreferenceController / \u84DD\u7259\u4F9D\u8D56\u5206\u7EC4\u95E8\u63A7\u7684 Web \u7B49\u4EF7\u7269\uFF09
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var BT_GROUPS = ['connDevCatConnected', 'connDevCatSaved', 'connDevCatFastPair'];
            function refresh() {
              if (!window.__qsTileState) return;
              var btOn = !!window.__qsTileState.get('bluetooth');
              BT_GROUPS.forEach(function(id) {
                var el = document.getElementById(id);
                if (el) el.style.display = btOn ? '' : 'none';
              });
              var ft = document.getElementById('connDevFooter');
              if (ft) ft.style.display = btOn ? 'none' : '';
            }
            window.__connDevAdd = function() {
              var wasOn = window.__qsTileState && window.__qsTileState.get('bluetooth');
              if (window.__qsTileState && !wasOn) {
                window.__qsTileState.sync('bluetooth', { active: true });
              }
              if (window.__qsToast) window.__qsToast(wasOn ? '\u6B63\u5728\u641C\u7D22\u9644\u8FD1\u7684\u8BBE\u5907' : '\u84DD\u7259\u5DF2\u5F00\u542F');
              refresh();
            };
            refresh();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 18) { refresh(); }
            });
          })();
        `;
