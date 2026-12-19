// ==================== settings-pages/network.js — 网络和互联网页：互联网摘要 + 飞行模式（NETWORK_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + NETWORK_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const NETWORK_PAGE_SCRIPT = `
          // v7.99 #10 二期：互联网摘要（InternetPreferenceControllerV2 语义）+ 飞行模式
          // 开关（AirplaneModePreferenceController 语义）——单一真源 window.__qsTileState
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            function refresh() {
              var sub = document.getElementById('netInternetSub');
              if (sub && window.__qsTileState) {
                var tile = window.__qsTileState.tile('internet');
                sub.textContent = (tile && tile.active) ? (tile.sub || '已连接') : '已关闭';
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
                  if (window.__qsToast) window.__qsToast(on ? '飞行模式已开启' : '飞行模式已关闭');
                });
              }
            }
            refresh(); bind();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 17) { refresh(); bind(); }
            });
          })();
        `;
