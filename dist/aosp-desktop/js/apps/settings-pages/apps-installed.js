export const APPS_INSTALLED_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var installedBox = document.getElementById('installedAppsList');
            var removedBox = document.getElementById('appMgmtRemovedSection');
            if (!installedBox || !removedBox) return;
            function postToDesktop(type, appId) {
              try { window.postMessage({ type: type, appId: appId }, '*'); } catch (e) {}
              if (window.parent && window.parent !== window) {
                try { window.parent.postMessage({ type: type, appId: appId }, '*'); } catch (e) {}
              }
            }
            function esc(s) {
// v11.50 #240\uFF1A\u5355\u6E90\u59D4\u6258\u2014\u2014\u8F6C\u4E49\u5B9E\u73B0\u6536\u655B apps/_shared/sanitize.js escapeHtml\uFF08\u672C\u6587\u4EF6\u6B63\u5219\u94FE\u9000\u5F79\uFF0C\u8D1F\u5411\u951A tests/v240\uFF09
              return window.__mdEscape(s);
            }
            function iconHtml(app) {
              // \u4E0E\u684C\u9762\u540C\u6E90\uFF1A\u672C\u5730 SVG\uFF08app-icons.js\uFF09\uFF0C\u4E0D\u518D\u8BFB\u9057\u7559\u7F51\u7EDC\u56FE app.iconUrl
              return '<div style="width:40px;height:40px;border-radius:11px;overflow:hidden;flex-shrink:0;">' + window.__getAppIconSVG(app.id) + '</div>';
            }
            function appCard(app, actionLabel, actionType, danger) {
              var isSystem = app.id === 'settings';
              var btn = isSystem
                ? '<span style="font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);opacity:.7;">\u7CFB\u7EDF\u5E94\u7528</span>'
                : '<button class="md3-btn ' + (danger ? 'md3-btn-tonal' : 'md3-btn-filled') + '" style="padding:6px 18px;font-size:var(--md-typescale-body-small-size);' + (danger ? 'color:#ff8a8a;' : '') + '" data-app-id="' + esc(app.id) + '" data-act="' + actionType + '">' + actionLabel + '</button>';
              return '<div class="md3-card" style="display:flex;align-items:center;gap:14px;padding:12px 16px;margin-bottom:10px;">' +
                iconHtml(app) +
                '<div style="flex:1;min-width:0;"><div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#e2e2e9);">' + esc(app.name) + '</div>' +
                '<div style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin-top:1px;">' + esc(app.id) + '</div></div>' +
                btn + '</div>';
            }
            function render() {
              var st = window.__state;
              installedBox.innerHTML = '';
              removedBox.innerHTML = '';
              if (!st || !Array.isArray(st.pagesApps)) {
                installedBox.innerHTML = '<div style="text-align:center;padding:40px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u684C\u9762\u72B6\u6001\u5C1A\u672A\u5C31\u7EEA</div>';
                return;
              }
              // \u5DF2\u5B89\u88C5\uFF1A\u62CD\u5E73 pagesApps\uFF0C\u6309 id \u53BB\u91CD\uFF08\u6587\u4EF6\u5939\u5185\u7684\u5E94\u7528\u540C\u6837\u7EB3\u5165\uFF09
              // fix(audit-E): \u6587\u4EF6\u5939\u771F\u5B9E\u5B57\u6BB5\u4E3A type:'folder' + apps\uFF08app.children \u6052
              // undefined\uFF09\u2014\u2014 \u6B64\u524D\u6587\u4EF6\u5939\u88AB\u5F53\u666E\u901A\u5E94\u7528\u5217\u5165\u53EF\u5378\u8F7D\u6E05\u5355\uFF08\u526F\u6807\u9898\u663E\u793A\u5185\u90E8
              // folder_xxx id\uFF09\uFF0C\u5176\u6210\u5458\u6C38\u4E0D\u51FA\u73B0\u5728\u6E05\u5355\u3002\u6539\u4E3A\u9012\u5F52\u5C55\u5F00\uFF1A\u8DF3\u8FC7\u6587\u4EF6\u5939\u81EA\u8EAB\u3001
              // \u5176 apps \u6210\u5458\u8BA1\u5165\u6E05\u5355\uFF08\u5D4C\u5957\u9632\u5FA1\uFF1A\u53EA\u4E0B\u94BB\u4E00\u5C42\uFF0C\u6587\u4EF6\u5939\u4E0D\u53EF\u5D4C\u5957\u653E\u7F6E\uFF09\u3002
              var seen = new Set();
              var removedIds = new Set((st.removedApps || []).map(function(a) { return a.id; }));
              var addApp = function(app) {
                if (!app || !app.id || seen.has(app.id) || removedIds.has(app.id)) return;
                seen.add(app.id);
                installedBox.insertAdjacentHTML('beforeend', appCard(app, '\u5378\u8F7D', 'uninstall', true));
              };
              st.pagesApps.forEach(function(page) {
                (page || []).forEach(function(app) {
                  if (app && app.type === 'folder') {
                    (app.apps || []).forEach(addApp);
                    return;
                  }
                  addApp(app);
                });
              });
              removedBox.innerHTML = '<div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 32%));margin:18px 4px 10px;">\u5DF2\u5378\u8F7D\uFF08\u70B9\u51FB\u6062\u590D\uFF09</div>';
              if (!(st.removedApps || []).length) {
                removedBox.insertAdjacentHTML('beforeend', '<div style="text-align:center;padding:22px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u6CA1\u6709\u5DF2\u5378\u8F7D\u7684\u5E94\u7528</div>');
              } else {
                st.removedApps.forEach(function(app) {
                  removedBox.insertAdjacentHTML('beforeend', appCard(app, '\u6062\u590D', 'restore', false));
                });
              }
              installedBox.querySelectorAll('[data-act="uninstall"]').forEach(function(btn) {
                btn.addEventListener('click', function() {
                  var id = btn.getAttribute('data-app-id');
                  if (confirm('\u786E\u5B9A\u5378\u8F7D\u8BE5\u5E94\u7528\uFF1F\\n\u5176\u684C\u9762\u56FE\u6807\u5C06\u88AB\u79FB\u9664\uFF08\u5E94\u7528\u6570\u636E\u4FDD\u7559\uFF09\uFF0C\u53EF\u968F\u65F6\u5728\u6B64\u6062\u590D\u3002')) {
                    // fix(audit-E): \u6587\u4EF6\u5939\u6210\u5458\u8D70\u6587\u4EF6\u5939\u5378\u8F7D\u6865\uFF08main.js \u7684 uninstall-app
                    // \u53EA\u626B pagesApps \u9876\u5C42\uFF0C\u547D\u4E2D\u4E0D\u4E86 folder.apps \u6210\u5458\uFF09\uFF1B
                    // \u9876\u5C42\u5E94\u7528\u7EF4\u6301\u539F\u6709 postMessage \u94FE\u8DEF\u4E0D\u53D8
                    var viaFolder = window.__settingsFolderUninstall ? window.__settingsFolderUninstall(id) : false;
                    if (!viaFolder) postToDesktop('uninstall-app', id);
                    setTimeout(render, 320);
                  }
                });
              });
              removedBox.querySelectorAll('[data-act="restore"]').forEach(function(btn) {
                btn.addEventListener('click', function() {
                  postToDesktop('restore-app', btn.getAttribute('data-app-id'));
                  setTimeout(render, 320);
                });
              });
            }
            render();
            // \u5B9E\u4F8B\u5E38\u9A7B\u5185\u5B58\uFF1A\u91CD\u65B0\u6FC0\u6D3B\u5B50\u9875\u65F6\u91CD\u5EFA\u5217\u8868\uFF0C\u53CD\u6620\u6700\u65B0\u5B89\u88C5\u72B6\u6001
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 6) render();
            });
          })();
        `;
