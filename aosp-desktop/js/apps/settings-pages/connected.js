// ==================== settings-pages/connected.js — 已连接的设备页：蓝牙单一真源接线（CONNECTED_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + CONNECTED_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const CONNECTED_PAGE_SCRIPT = `
          // v8.00 #10 三期：蓝牙单一真源接线（AddDevicePreferenceController /
          // DiscoverableFooterPreferenceController / 蓝牙依赖分组门控的 Web 等价物）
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
              if (window.__qsToast) window.__qsToast(wasOn ? '正在搜索附近的设备' : '蓝牙已开启');
              refresh();
            };
            refresh();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 18) { refresh(); }
            });
          })();
        `;
