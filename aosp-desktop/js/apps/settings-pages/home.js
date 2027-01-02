export const HOME_PAGE_SCRIPT=`
            // \u4E3B\u9875\u52A8\u6001\u5FBD\u6807\uFF1A\u5F53\u524D\u6A21\u5F0F\u540D + \u5F53\u524D\u52A8\u753B\u9884\u8BBE\u540D
            (function() {
              var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
              function refresh() {
                var hint = document.getElementById('profileModeHint');
                if (hint && window.__profiles) hint.innerText = window.__profiles.current() === 'work' ? '\u5DE5\u4F5C' : '\u4E2A\u4EBA';
                var animHint = document.getElementById('animPresetHint');
                if (animHint && window.__animPresets) animHint.innerText = window.__animPresets.currentName();
                var bgHint = document.getElementById('bgModeHint');
                if (bgHint && window.__bgFreeze) bgHint.innerText = window.__bgFreeze.modeName();
                var navHint = document.getElementById('navModeHint');
                if (navHint && window.__navBar) navHint.innerText = window.__navBar.enabled() ? '\u4E09\u952E\u5BFC\u822A' : '\u624B\u52BF\u5BFC\u822A';
                // v7.99 #10 \u4E8C\u671F\uFF1A\u5B58\u50A8\u4E00\u7EA7\u6458\u8981 \u2014\u2014 TopLevelStoragePreferenceController \u8BED\u4E49
                // storage_summary\u300C\u5DF2\u4F7F\u7528 X - \u8FD8\u5269 Y\u300D\uFF08X=\u4F7F\u7528\u7387\uFF0CY=\u5269\u4F59\u7A7A\u95F4\uFF09\uFF0C
                // window.__storageStats \u5355\u4E00\u771F\u6E90\u5F02\u6B65\u5237\u65B0\uFF08\u4E0E\u5B58\u50A8\u9875 7 \u540C\u6E90\uFF09
                var storageSub = document.getElementById('settingsStorageSub');
                if (storageSub && window.__storageStats) {
                  window.__storageStats.collect().then(function(s) {
                    if (!storageSub.isConnected) return; // \u884C\u968F\u9875\u9762\u79BB\u573A\u5219\u4E22\u5F03
                    var pct = s.idb && s.idb.quota ? (s.idb.usage / s.idb.quota) * 100 : 0;
                    var free = s.idb && s.idb.quota ? (s.idb.quota - s.idb.usage) : 0;
                    storageSub.textContent = '\u5DF2\u4F7F\u7528 ' + Math.round(Math.min(100, pct)) + '% - \u8FD8\u5269 ' + window.__storageStats.formatBytes(free);
                  }).catch(function() {});
                }
              }
              refresh();
              bindDoc('settings', 'app-page-active', function(e) {
                if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 0) refresh();
              });
              // v7.51 issue#7\uFF1A\u6302\u8F7D\u53CC\u680F\u5206\u5C4F\uFF08\u5E42\u7B49\uFF09\u2014\u2014\u9996\u6B21\u6267\u884C + \u6BCF\u6B21\u9875\u9762\u6FC0\u6D3B/\u5F39\u56DE\u6808\u6839\u91CD\u4F30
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
