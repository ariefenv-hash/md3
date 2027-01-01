export const PERMISSIONS_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var list = document.getElementById('permAppsList');
            if (!list) return;
            // \u672C\u5E94\u7528\u4E0E\u684C\u9762\u540C\u6587\u6863\u8FD0\u884C\uFF08\u539F\u751F\u9875\u9762\uFF09\uFF0Cwindow.__permissions \u7531 main.js \u521D\u59CB\u5316 permissions.js \u65F6\u6CE8\u518C
            function esc(s) {
// v11.50 #240\uFF1A\u5355\u6E90\u59D4\u6258\u2014\u2014\u8F6C\u4E49\u5B9E\u73B0\u6536\u655B apps/_shared/sanitize.js escapeHtml\uFF08\u672C\u6587\u4EF6\u6B63\u5219\u94FE\u9000\u5F79\uFF0C\u8D1F\u5411\u951A tests/v240\uFF09
              return window.__mdEscape(s);
            }
            function permLabel(k) {
              var meta = window.__permissions && window.__permissions.PERMISSION_META && window.__permissions.PERMISSION_META[k];
              return meta ? meta.label : k;
            }
            function renderList() {
              var P = window.__permissions;
              list.innerHTML = '';
              if (!P) {
                list.innerHTML = '<div style="text-align:center;padding:40px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u6743\u9650\u670D\u52A1\u5C1A\u672A\u5C31\u7EEA</div>';
                return;
              }
              var all = P.getAllPermissions();
              var appIds = Object.keys(all).filter(function(id) {
                var rec = all[id] || {};
                return Object.keys(rec).some(function(k) { return k[0] !== '_'; });
              });
              if (!appIds.length) {
                list.innerHTML = '<div style="text-align:center;padding:48px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-medium-size);line-height:1.8;">\u6682\u65E0\u6743\u9650\u7533\u8BF7\u8BB0\u5F55<br><span style="font-size:12px;opacity:0.8;">\u5E94\u7528\u9996\u6B21\u4F7F\u7528\u76F8\u673A / \u4F4D\u7F6E\u7B49\u80FD\u529B\u65F6\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC</span></div>';
                return;
              }
              appIds.forEach(function(appId) {
                var rec = all[appId] || {};
                var perms = Object.keys(rec).filter(function(k) { return k[0] !== '_'; });
                if (!perms.length) return;
                var appName = rec.__name || appId;
                // \u56FE\u6807\u4E0E\u684C\u9762\u540C\u6E90\uFF1A\u672C\u5730 SVG\uFF0C\u4E0D\u518D\u8BFB localStorage \u9057\u7559\u7F51\u7EDC\u56FE __icon
                var iconHtml = '<div style="width:38px;height:38px;border-radius:11px;overflow:hidden;flex-shrink:0;">' + window.__getAppIconSVG(appId) + '</div>';
                var chipRows = perms.map(function(pk) {
                  var checked = rec[pk] ? ' checked' : '';
                  return '<div style="display:flex;align-items:center;gap:8px;width:50%;min-width:150px;padding:5px 0;box-sizing:border-box;">' +
                    '<span style="font-size:var(--md-typescale-body-small-size);color:var(--md-on-surface-variant,#9a9b9e);flex:1;">' + esc(permLabel(pk)) + '</span>' +
                    '<label class="md3-switch" style="transform:scale(0.8);transform-origin:right center;"><input type="checkbox" data-app="' + esc(appId) + '" data-perm="' + esc(pk) + '"' + checked + '><span class="slider"><span class="thumb"></span></span></label>' +
                    '</div>';
                }).join('');
                var card = document.createElement('div');
                card.className = 'md3-card';
                card.style.cssText = 'padding:10px 16px;margin-bottom:12px;';
                card.innerHTML =
                  '<div style="display:flex;align-items:center;gap:12px;padding:4px 0 8px;">' + iconHtml +
                  '<span style="flex:1;font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#e2e2e9);">' + esc(appName) + '</span>' +
                  '<span style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);">' + perms.length + ' \u9879\u6743\u9650</span></div>' +
                  '<div style="display:flex;flex-wrap:wrap;gap:0 10px;">' + chipRows + '</div>';
                list.appendChild(card);
              });
              list.querySelectorAll('input[type="checkbox"]').forEach(function(input) {
                input.addEventListener('change', function() {
                  P.setPermission(input.getAttribute('data-app'), input.getAttribute('data-perm'), input.checked);
                  if (window.showSystemToast) window.showSystemToast(input.checked ? '\u5DF2\u5141\u8BB8\u8BE5\u6743\u9650' : '\u5DF2\u62D2\u7EDD\u8BE5\u6743\u9650\uFF0C\u5E94\u7528\u4E0B\u6B21\u8C03\u7528\u65F6\u751F\u6548');
                });
              });
            }
            document.getElementById('permResetBtn').addEventListener('click', function() {
              var P = window.__permissions;
              if (!P) return;
              if (confirm('\u786E\u5B9A\u91CD\u7F6E\u5168\u90E8\u6743\u9650\u8BB0\u5F55\uFF1F\\n\u6240\u6709\u5E94\u7528\u4E0B\u6B21\u4F7F\u7528\u654F\u611F\u80FD\u529B\u65F6\u5C06\u91CD\u65B0\u5F39\u51FA\u6388\u6743\u8BE2\u95EE\u3002')) {
                P.clearAllPermissions();
                renderList();
                if (window.showSystemToast) window.showSystemToast('\u5DF2\u91CD\u7F6E\u5168\u90E8\u6743\u9650\u8BB0\u5F55');
              }
            });
            renderList();
            // \u5E94\u7528\u5B9E\u4F8B\u5E38\u9A7B\u5185\u5B58\uFF1A\u6BCF\u6B21\u8BE5\u5B50\u9875\u91CD\u65B0\u6FC0\u6D3B\u65F6\u91CD\u5EFA\u5217\u8868\uFF0C\u53CD\u6620\u6700\u65B0\u6743\u9650\u72B6\u6001
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 5) renderList();
            });
          })();
        `;
