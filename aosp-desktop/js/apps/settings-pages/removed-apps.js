export const REMOVED_APPS_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var list = document.getElementById('removedAppsList');
            if (!list) return;
            // \u672C\u5E94\u7528\u7531\u684C\u9762\u6587\u6863 DOM \u6CE8\u5165\u6E32\u67D3\uFF1Awindow \u5373\u684C\u9762\u4E0A\u4E0B\u6587\u3002
            // \u6062\u590D\u6D88\u606F\u5FC5\u987B\u53D1\u7ED9\u684C\u9762\u81EA\u8EAB\uFF08\u65E7\u5B9E\u73B0 window.parent \u5728\u58F3\u9875 iframe \u5D4C\u5957\u65F6
            // \u6307\u5411\u58F3\u9875\uFF0C\u58F3\u9875\u65E0\u76D1\u542C\u5668\uFF0C\u5BFC\u81F4"\u70B9\u6062\u590D\u65E0\u53CD\u5E94"\uFF09\uFF1Bparent \u4EC5\u4F5C iframe
            // \u627F\u8F7D\u5F62\u6001\u7684\u515C\u5E95\uFF08\u6B64\u65F6 parent \u624D\u662F\u684C\u9762\uFF09\u3002
            function postRestore(appId) {
              try { window.postMessage({ type: 'restore-app', appId: appId }, '*'); } catch (e) {}
              if (window.parent && window.parent !== window) {
                try { window.parent.postMessage({ type: 'restore-app', appId: appId }, '*'); } catch (e) {}
              }
            }
            function renderList() {
              var removed = [];
              try { removed = JSON.parse(localStorage.getItem('aosp-desktop:removed-apps') || '[]'); } catch(e) {}
              list.innerHTML = '';
              if (removed.length === 0) {
                list.innerHTML = '<div style="text-align:center;padding:48px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-medium-size);">\u6682\u65E0\u5DF2\u79FB\u9664\u7684\u5E94\u7528</div>';
                return;
              }
              removed.forEach(function(app) {
                var item = document.createElement('div');
                item.className = 'md3-card';
                item.style.cssText = 'display:flex;align-items:center;gap:14px;padding:14px 18px;margin-bottom:12px;';
                // \u56FE\u6807\u4E0E\u684C\u9762\u540C\u6E90\uFF1A\u672C\u5730 SVG\uFF08app-icons.js\uFF09\uFF0C\u4E0D\u518D\u8BFB\u9057\u7559\u7F51\u7EDC\u56FE app.iconUrl
                var iconHTML = '<div style="width:42px;height:42px;border-radius:12px;overflow:hidden;flex-shrink:0;">' + window.__getAppIconSVG(app.id) + '</div>';
                item.innerHTML = iconHTML + '<span style="flex:1;font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,hsl(var(--md-h,215) 10% 90%));">'+app.name+'</span><button class="md3-btn md3-btn-filled" style="padding:6px 18px;font-size:var(--md-typescale-body-small-size);" data-app-id="'+app.id+'" data-act="restore">\u6062\u590D</button>';
                item.querySelector('[data-act="restore"]').addEventListener('click', function() {
                  var appId = this.getAttribute('data-app-id');
                  postRestore(appId);
                  setTimeout(function() { if (window.popSubPage) window.popSubPage(); }, 300);
                });
                list.appendChild(item);
              });
            }
            renderList();
            // \u5E94\u7528\u5B9E\u4F8B\u5E38\u9A7B\u5185\u5B58\uFF1A\u6BCF\u6B21\u8BE5\u5B50\u9875\u91CD\u65B0\u6FC0\u6D3B\u65F6\u91CD\u5EFA\u5217\u8868\uFF0C\u907F\u514D\u5C55\u793A\u5DF2\u6062\u590D\u8FC7\u7684\u65E7\u6761\u76EE
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 3) renderList();
            });
          })();
        `;
