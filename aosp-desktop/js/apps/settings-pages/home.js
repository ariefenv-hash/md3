// ==================== settings-pages/home.js — 设置主页动态徽标（当前模式名 + 动画预设名）（HOME_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + HOME_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const HOME_PAGE_SCRIPT = `
            // 主页动态徽标：当前模式名 + 当前动画预设名
            (function() {
              var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
              function refresh() {
                var hint = document.getElementById('profileModeHint');
                if (hint && window.__profiles) hint.innerText = window.__profiles.current() === 'work' ? '工作' : '个人';
                var animHint = document.getElementById('animPresetHint');
                if (animHint && window.__animPresets) animHint.innerText = window.__animPresets.currentName();
                var bgHint = document.getElementById('bgModeHint');
                if (bgHint && window.__bgFreeze) bgHint.innerText = window.__bgFreeze.modeName();
                var navHint = document.getElementById('navModeHint');
                if (navHint && window.__navBar) navHint.innerText = window.__navBar.enabled() ? '三键导航' : '手势导航';
                // v7.99 #10 二期：存储一级摘要 —— TopLevelStoragePreferenceController 语义
                // storage_summary「已使用 X - 还剩 Y」（X=使用率，Y=剩余空间），
                // window.__storageStats 单一真源异步刷新（与存储页 7 同源）
                var storageSub = document.getElementById('settingsStorageSub');
                if (storageSub && window.__storageStats) {
                  window.__storageStats.collect().then(function(s) {
                    if (!storageSub.isConnected) return; // 行随页面离场则丢弃
                    var pct = s.idb && s.idb.quota ? (s.idb.usage / s.idb.quota) * 100 : 0;
                    var free = s.idb && s.idb.quota ? (s.idb.quota - s.idb.usage) : 0;
                    storageSub.textContent = '已使用 ' + Math.round(Math.min(100, pct)) + '% - 还剩 ' + window.__storageStats.formatBytes(free);
                  }).catch(function() {});
                }
              }
              refresh();
              bindDoc('settings', 'app-page-active', function(e) {
                if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 0) refresh();
              });
              // v7.51 issue#7：挂载双栏分屏（幂等）——首次执行 + 每次页面激活/弹回栈根重估
              var tpRoot = document.querySelector('.tp-root');
              function tpBoot() {
                var root = document.querySelector('.tp-root:not([data-tp-mounted="1"])') || tpRoot;
                if (root && window.__settingsTwoPaneMount) window.__settingsTwoPaneMount(root);
                if (window.__settingsTwoPaneReEval) window.__settingsTwoPaneReEval();
              }
              tpBoot();
              bindDoc('settings', 'app-page-active', function(e) {
                if (e.detail && e.detail.appId === 'settings') tpBoot();
              });
            })();
          `;
