export const DESKTOP_DOCK_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var P = window.__desktopPrefs;
            var D = window.__dockPrefs;

            function chipHTML(group, val, cur, label) {
              var on = String(val) === String(cur);
              return '<button type="button" class="dp-chip" data-group="' + group + '" data-v="' + val + '"' +
                ' style="padding:8px 16px;border-radius:999px;border:1.5px solid ' + (on ? 'hsl(var(--md-h,215) 85% 60%)' : 'var(--md-outline-variant,transparent)') +
                ';background:' + (on ? 'hsl(var(--md-h,215) 80% 55% / .16)' : 'var(--md-surface-container,#232529)') +
                ';color:' + (on ? 'hsl(var(--md-h,215) 85% 70%)' : 'var(--md-on-surface,#e2e2e9)') +
                ';font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);cursor:pointer;">' + label + '</button>';
            }

            function appTile(id, name, removable, iconSvg) {
              return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:64px;">' +
                '<div style="position:relative;width:52px;height:52px;">' +
                '<div style="width:52px;height:52px;border-radius:13px;overflow:hidden;">' + iconSvg + '</div>' +
                (removable ? '<button type="button" class="dp-dock-remove" data-id="' + id + '" aria-label="\u79FB\u9664 ' + name + '"' +
                  ' style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:none;cursor:pointer;' +
                  'background:hsl(var(--md-h,215) 70% 55%);color:#fff;font-size:var(--md-typescale-body-small-size);line-height:var(--md-typescale-body-medium-line-height);text-align:center;">\xD7</button>' : '') +
                '</div>' +
                '<span style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + name + '</span>' +
                '</div>';
            }

            function render() {
              if (!P || !D) return;
              var p = P.get();
              var colEl = document.getElementById('dpColChips');
              var rowEl = document.getElementById('dpRowChips');
              if (colEl) {
                var html = chipHTML('cols', 'auto', p.cols, '\u81EA\u52A8');
                for (var i = 0; i < P.cols.length; i++) html += chipHTML('cols', P.cols[i], p.cols, String(P.cols[i]));
                colEl.innerHTML = html;
              }
              if (rowEl) {
                var html2 = chipHTML('rows', 'auto', p.rows, '\u81EA\u52A8');
                for (var j = 0; j < P.rows.length; j++) html2 += chipHTML('rows', P.rows[j], p.rows, String(P.rows[j]));
                rowEl.innerHTML = html2;
              }
              var swE = document.getElementById('dpDockEnabled');
              var swR = document.getElementById('dpDockRecents');
              var swM = document.getElementById('dpMacEffect');
              if (swE) (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(swE, !!p.dockEnabled); // #70\uFF08Dock \u8BBE\u7F6E\u91CD\u6E32\u67D3\u8DEF\u5F84\uFF09
              if (swR) (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(swR, !!p.dockRecents);
              if (swM) (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(swM, !!p.dockMacEffect);
              var swT = document.getElementById('dpTaskbarEnabled');
              if (swT) (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(swT, !!p.taskbarEnabled); // #72\uFF08\u5E73\u677F\u4EFB\u52A1\u680F\uFF09
              var mgEl = document.getElementById('dpMagnify');
              var mgVal = document.getElementById('dpMagnifyVal');
              if (mgEl) mgEl.value = String(p.dockMagnify);
              if (mgVal) mgVal.innerText = Number(p.dockMagnify).toFixed(2) + '\xD7';

              var countEl = document.getElementById('dpCountChips');
              if (countEl) {
                var html3 = '';
                for (var k = 1; k <= P.dockMax; k++) html3 += chipHTML('dockCount', k, p.dockCount, String(k));
                countEl.innerHTML = html3;
              }
              var styleEl = document.getElementById('dpRecentsStyleChips');
              if (styleEl) {
                styleEl.innerHTML =
                  chipHTML('recentsStyle', 'carousel', p.recentsStyle, '3D \u8F6E\u64AD\uFF08\u9ED8\u8BA4\uFF09') +
                  chipHTML('recentsStyle', 'classic', p.recentsStyle, '\u7ECF\u5178\u5E73\u94FA') +
                  chipHTML('recentsStyle', 'tablet', p.recentsStyle, '\u5E73\u677F\u7F51\u683C');
              }
              var maxHint = document.getElementById('dpDockMaxHint');
              if (maxHint) maxHint.innerText = String(P.dockMax);

              var itemsEl = document.getElementById('dpDockItems');
              var poolEl = document.getElementById('dpDockPool');
              if (itemsEl) {
                var items = D.items();
                if (!items.length) {
                  itemsEl.innerHTML = '<span style="font-size:12px;color:var(--md-on-surface-variant);">Dock \u4E3A\u7A7A \u2014\u2014 \u4ECE\u4E0B\u65B9\u6DFB\u52A0\uFF0C\u6216\u957F\u6309\u684C\u9762\u5E94\u7528\u56FE\u6807\u9009\u62E9\u300C\u6DFB\u52A0\u5230 Dock\u300D</span>';
                } else {
                  var h4 = '';
                  for (var m = 0; m < items.length; m++) {
                    var a = D.allApps().filter(function(x) { return x.id === items[m]; })[0];
                    if (!a) continue;
                    h4 += appTile(a.id, a.name, true, window.__getAppIconSVG(a.id));
                  }
                  itemsEl.innerHTML = h4;
                }
              }
              if (poolEl) {
                var pool = D.allApps().filter(function(x) { return D.items().indexOf(x.id) === -1; });
                var h5 = '';
                for (var n = 0; n < pool.length; n++) {
                  h5 += appTile(pool[n].id, pool[n].name, false, window.__getAppIconSVG(pool[n].id));
                }
                poolEl.innerHTML = h5 || '<span style="font-size:12px;color:var(--md-on-surface-variant);">\u5168\u90E8\u5E94\u7528\u90FD\u5DF2\u5728 Dock \u4E0A</span>';
              }
            }

            bindDoc('settings', 'click', function(e) {
              var chip = e.target && e.target.closest ? e.target.closest('.dp-chip') : null;
              if (chip && chip.isConnected) {
                var g = chip.getAttribute('data-group');
                var v = chip.getAttribute('data-v');
                var val = (v === 'auto') ? 'auto' : parseInt(v, 10);
                if (g === 'dockCount') val = parseInt(v, 10);
                if (g === 'recentsStyle') val = v; // \u5B57\u7B26\u4E32\u6863\u4F4D\uFF08carousel/classic\uFF09\u4E0D\u7ECF parseInt
                P.set(g, val);
                render();
                return;
              }
              var rm = e.target && e.target.closest ? e.target.closest('.dp-dock-remove') : null;
              if (rm && rm.isConnected) {
                D.remove(rm.getAttribute('data-id'));
                render();
                return;
              }
              // \u6C60\u70B9\u6309 = \u6DFB\u52A0\uFF08\u6EE1\u5458\u7531 addToDock \u62D2\u7EDD\u5E76\u5410\u53F8\u63D0\u793A\uFF09
              var poolTile = e.target && e.target.closest ? e.target.closest('#dpDockPool > div') : null;
              if (poolTile && poolTile.isConnected) {
                var btn = poolTile.querySelector ? null : null;
                var id = null;
                var nameEl = poolTile.querySelector('span');
                var added = false;
                var all = D.allApps();
                for (var i = 0; i < all.length; i++) {
                  if (nameEl && all[i].name === nameEl.innerText) { id = all[i].id; break; }
                }
                if (id) added = D.add(id);
                if (added && window.showSystemToast) window.showSystemToast('\u5DF2\u6DFB\u52A0\u5230 Dock');
                else if (!added && window.showSystemToast) window.showSystemToast('Dock \u5DF2\u6EE1\uFF08\u6700\u591A ' + P.dockMax + ' \u4E2A\uFF09');
                render();
              }
            });

            bindDoc('settings', 'change', function(e) {
              var t = e.target;
              if (!t || !t.id) return;
              if (t.id === 'dpDockEnabled') P.set('dockEnabled', !!t.checked);
              else if (t.id === 'dpDockRecents') P.set('dockRecents', !!t.checked);
              else if (t.id === 'dpMacEffect') P.set('dockMacEffect', !!t.checked);
              else if (t.id === 'dpTaskbarEnabled') P.set('taskbarEnabled', !!t.checked); // #72
              else if (t.id === 'dpMagnify') P.set('dockMagnify', parseFloat(t.value));
              else return;
            });

            // \u62D6\u52A8\u4E2D\u5B9E\u65F6\u53CD\u9988\uFF08input \u4E8B\u4EF6\uFF09\uFF1Alabel \u5373\u65F6\u5237\u65B0 + \u504F\u597D\u5373\u65F6\u751F\u6548
            bindDoc('settings', 'input', function(e) {
              var t = e.target;
              if (!t || t.id !== 'dpMagnify') return;
              var v = parseFloat(t.value);
              var lb = document.getElementById('dpMagnifyVal');
              if (lb) lb.innerText = v.toFixed(2) + '\xD7';
              P.set('dockMagnify', v);
            });

            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 14) render();
            });
            render();
          })();
        `;
