import{AOSP_ICONS as e}from"../../icons-aosp.js";export const STORAGE_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(t, f, o); };
            var aosp = document.getElementById('storageAosp');
            var ov = document.getElementById('storageOverview');
            var byOwnerBox = document.getElementById('storageByOwner');
            var topBox = document.getElementById('storageTopKeys');
            if (!ov) return;
            function fmt(b) { return window.__storageStats ? window.__storageStats.formatBytes(b) : (b || 0) + ' B'; }
            function nameOf(owner) { return window.__storageStats ? window.__storageStats.ownerDisplayName(owner) : owner; }
            function bar(pct, hue) {
              var p = Math.max(1.5, Math.min(100, pct || 0));
              return '<div style="height:6px;border-radius:3px;background:var(--md-outline-variant);overflow:hidden;margin-top:8px;"><div style="height:100%;width:' + p + '%;border-radius:3px;background:hsl(' + (hue || 215) + ' 70% 55%);"></div></div>';
            }
            function esc(s) { return window.__mdEscape(s); } // v11.50 #240 \u5355\u6E90\u59D4\u6258
            // AOSP \u6743\u5A01\u9AA8\u67B6\uFF08\u9759\u6001\u4E00\u6B21\u6CE8\u5165\uFF1B\u5927\u5C0F/\u767E\u5206\u6BD4\u52A8\u6001\u56DE\u586B\uFF09
            aosp.innerHTML =
              /* storage_summary(2)\uFF1AUsageProgressBarPreference \u7B49\u4EF7 */
              '<div class="md3-card" data-test="storage-summary" style="padding:18px 18px 14px;margin-bottom:12px;">' +
                '<div style="font-size:34px;font-weight:var(--md-typescale-title-large-weight);color:var(--md-on-surface,#e2e2e9);line-height:1.1;"><span id="stgSummaryPct">--</span></div>' +
                '<div id="stgSummaryBar" style="margin-top:10px;"></div>' +
                '<div style="font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:8px;" id="stgSummaryLine">\u6B63\u5728\u7EDF\u8BA1\u2026</div>' +
              '</div>' +
              /* storage_spinner(1)\uFF1A\u5355\u5377\u9690\u85CF\u6CE8\u8BB0\uFF08setVisible(getCount()>1) \u95E8\u63A7\u5B9E\u62C9\uFF09 */
              '<div class="theme-section-hint" data-test="storage-spinner-note" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin:0 4px 10px;opacity:0.8;line-height:1.6;">' +
                '\u5B58\u50A8\u9009\u62E9\u5668\uFF08storage_spinner\uFF09\uFF1A\u672C\u673A\u4E3A\u5355\u4E00\u5185\u7F6E\u5377\uFF0C\u591A\u5377\u9009\u62E9\u4E0D\u9002\u7528\u2014\u2014AOSP \u5355\u5377\u8BBE\u5907 setVisible(false) \u540C\u6784\uFF0C\u6CE8\u8BB0\u5448\u73B0\u3002</div>' +
              /* toggle_asm(3)\uFF1A\u5B58\u50A8\u7A7A\u95F4\u7BA1\u7406\u5668\uFF08PrimarySwitch\uFF1BWeb \u65E0 Storage Manager \u5907\u4EFD\u540E\u7AEF\u2192\u5F00\u5173\u7981\u7528\u6CE8\u8BB0\uFF09 */
              '<div class="md3-card" style="padding:4px 0;overflow:hidden;margin-bottom:12px;">' +
                '<div class="md3-list-item" data-test="storage-asm" style="cursor:default;">' +
                  '<div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgStorage||""}</div>' +
                  '<span class="md3-list-item-text">\u5B58\u50A8\u7A7A\u95F4\u7BA1\u7406\u5668' +
                    '<span style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;line-height:1.5;">\u81EA\u52A8\u91CA\u653E\u7A7A\u95F4\uFF08Web \u5F62\u6001\u65E0\u5907\u4EFD\u540E\u7AEF\uFF0C\u5FE0\u5B9E\u5448\u73B0\u4E0D\u53EF\u7528\uFF09</span>' +
                  '</span>' +
                  '<label class="md3-switch"><input type="checkbox" id="stgAsmSwitch" disabled><span class="slider"><span class="thumb"></span></span></label>' +
                '</div>' +
              '</div>' +
              /* free_up_space(4)\uFF1ACardPreference \u2192 Web \u771F\u5B9E\u8DF3\u8F6C\u5185\u5EFA\u6587\u4EF6\u5E94\u7528\uFF08AOSP \u8DF3\u6587\u4EF6\u6781\u5BA2\uFF09 */
              '<div class="md3-card md3-card-elevated" data-test="storage-free-up" id="stgFreeUpBtn" role="button" tabindex="0" style="padding:14px 18px;margin-bottom:14px;cursor:pointer;">' +
                '<div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">\u91CA\u653E\u7A7A\u95F4</div>' +
                '<div style="font-size:var(--md-typescale-body-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin-top:4px;">\u524D\u5F80\u6587\u4EF6\u5E94\u7528\u7BA1\u7406\u548C\u91CA\u653E\u7A7A\u95F4</div>' +
              '</div>' +
              /* \u5206\u7C7B 9 \u884C\uFF08StorageItemPreference\uFF1Bicon \u9010 path \u5B9E\u8BC1 icons-aosp stg* \u952E\uFF09 */
              '<div class="md3-card" data-test="storage-categories" style="padding:4px 0;overflow:hidden;margin-bottom:12px;">' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgFolder||""}</div><span class="md3-list-item-text">\u6587\u4EF6<span data-test="stg-size-files" id="stgSizeFiles" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgPhoto||""}</div><span class="md3-list-item-text">\u56FE\u7247<span id="stgSizeImages" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgMovies||""}</div><span class="md3-list-item-text">\u89C6\u9891<span id="stgSizeVideos" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgAudio||""}</div><span class="md3-list-item-text">\u97F3\u9891<span id="stgSizeAudio" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgApps||""}</div><span class="md3-list-item-text">\u5E94\u7528<span id="stgSizeApps" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgGames||""}</div><span class="md3-list-item-text">\u6E38\u620F<span id="stgSizeGames" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgFolder||""}</div><span class="md3-list-item-text">\u6587\u6863<span id="stgSizeDocuments" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgCategory||""}</div><span class="md3-list-item-text">\u5176\u4ED6<span id="stgSizeOther" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgTrash||""}</div><span class="md3-list-item-text">\u56DE\u6536\u7AD9<span id="stgSizeTrash" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
              '</div>' +
              /* storage_category_splitter(201)\u300C\u7CFB\u7EDF\u300D\uFF1Apref_system + temporary_files */
              '<div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 32%));margin:0 4px 8px;" data-test="storage-system-label">\u7CFB\u7EDF</div>' +
              '<div class="md3-card" data-test="storage-system" style="padding:4px 0;overflow:hidden;margin-bottom:12px;">' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgAndroid||""}</div><span class="md3-list-item-text">Android 17<span id="stgSizeSystem" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
                '<div style="height:1px;background:var(--md-outline-variant);margin:0 16px;"></div>' +
                '<div class="md3-list-item" style="cursor:default;"><div class="md3-list-item-icon" style="color:var(--md-primary,hsl(var(--md-h,215) 80% 55%));">${e.stgDatabase||""}</div><span class="md3-list-item-text">\u4E34\u65F6\u7CFB\u7EDF\u6587\u4EF6<span id="stgSizeTemp" style="display:block;font-size:12px;color:var(--md-on-surface-variant,#9a9b9e);margin-top:3px;">\u2026</span></span></div>' +
              '</div>' +
              /* pref_non_current_users(204)\uFF1A\u5355\u7528\u6237\u7A7A\u5206\u7C7B\u6CE8\u8BB0 */
              '<div class="theme-section-hint" data-test="storage-other-users-note" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin:0 4px 12px;opacity:0.8;line-height:1.6;">' +
                '\u5176\u4ED6\u7528\u6237\uFF08pref_non_current_users\uFF09\uFF1A\u672C\u673A\u4E3A\u5355\u7528\u6237\u5F62\u6001\uFF0CNonCurrentUserController \u8FD4\u56DE\u7A7A\u5217\u8868\u5206\u7C7B\u4E0D\u6E32\u67D3\uFF08AOSP \u591A\u7528\u6237\u8BBE\u5907\u624D\u663E\u793A\uFF09\uFF0C\u6CE8\u8BB0\u5448\u73B0\u3002</div>';
            // \u91CA\u653E\u7A7A\u95F4\u5361 \u2192 \u5185\u5EFA\u6587\u4EF6\u5E94\u7528\uFF08AOSP \u8DF3\u300C\u6587\u4EF6\u6781\u5BA2\u300D\uFF0COPEN_APP \u6DF1\u94FE\u8BED\u4E49\uFF09
            var freeUp = document.getElementById('stgFreeUpBtn');
            if (freeUp) {
              var openFiles = function() {
                try { window.postMessage({ type: 'OPEN_APP', appId: 'files' }, '*'); } catch (e) {}
                try { window.parent.postMessage({ type: 'OPEN_APP', appId: 'files' }, '*'); } catch (e) {}
              };
              freeUp.addEventListener('click', openFiles);
              freeUp.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFiles(); }
              });
            }
            function fill(id, text) {
              var el = document.getElementById(id);
              if (el && el.isConnected) el.textContent = text;
            }
            function render() {
              if (!window.__storageStats) {
                ov.innerHTML = '<div style="text-align:center;padding:40px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u7EDF\u8BA1\u670D\u52A1\u5C1A\u672A\u5C31\u7EEA</div>';
                return;
              }
              ov.innerHTML = '<div style="text-align:center;padding:26px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">'
                + '<span id="storageStatLoader" style="display:inline-block;vertical-align:middle;width:26px;height:26px;color:var(--md-primary,hsl(var(--md-h,215) 80% 60%));"></span>'
                + '<span style="vertical-align:middle;margin-left:8px;">\u6B63\u5728\u7EDF\u8BA1\u2026</span></div>';
              var statLoaderBox = document.getElementById('storageStatLoader');
              if (statLoaderBox && window.__m3eLoader) window.__m3eLoader.mount(statLoaderBox, { size: 26 });
              byOwnerBox.innerHTML = '';
              topBox.innerHTML = '';
              window.__storageStats.collect().then(function(s) {
                var usage = s.idb.usage || 0, quota = s.idb.quota || 0;
                var remain = Math.max(0, quota - usage);
                var pct = quota ? Math.round(usage / quota * 100) : 0;
                // storage_summary \u884C\uFF1A\u5DF2\u4F7F\u7528 %1$s - \u8FD8\u5269 %2$s\uFF08zh \u6A21\u677F\uFF09+ \u5927\u767E\u5206\u6BD4 + \u8FDB\u5EA6\u6761
                fill('stgSummaryPct', pct + '%');
                fill('stgSummaryLine', '\u5DF2\u4F7F\u7528 ' + fmt(usage) + ' - \u8FD8\u5269 ' + (quota ? fmt(remain) : '\u672A\u77E5'));
                var barBox = document.getElementById('stgSummaryBar');
                if (barBox && barBox.isConnected) barBox.innerHTML = bar(quota ? usage / quota * 100 : 0, 215);
                // \u5206\u7C7B\u884C\uFF08\u771F\u5B9E\u6570\u636E\uFF1AVFS mime \u805A\u5408 + byOwner \u5F52\u5C5E\uFF1BVFS \u952E\u5F52 files \u4E0D\u53CC\u8BA1\uFF09
                var vfsU = (window.__vfs && window.__vfs.usage) ? window.__vfs.usage() : { bytes: 0 };
                var byT = (window.__vfs && window.__vfs.usageByType) ? window.__vfs.usageByType() : { image: 0, video: 0, audio: 0, document: 0, other: 0 };
                var sysBytes = 0, appBytes = 0;
                (s.byOwner || []).forEach(function(o) {
                  if (o.owner === '__system') sysBytes += o.bytes;
                  else if (o.owner !== '__other' && o.owner !== 'files') appBytes += o.bytes;
                });
                var otherBytes = Math.max(0, usage - (vfsU.bytes || 0) - appBytes - sysBytes);
                fill('stgSizeFiles', fmt(vfsU.bytes || 0) + ' \xB7 ' + (vfsU.files || 0) + ' \u4E2A\u6587\u4EF6');
                fill('stgSizeImages', fmt(byT.image));
                fill('stgSizeVideos', fmt(byT.video));
                fill('stgSizeAudio', fmt(byT.audio));
                fill('stgSizeApps', fmt(appBytes));
                fill('stgSizeGames', fmt(0));      // \u65E0\u6E38\u620F\u5A92\u4F53\u6570\u636E\u57DF \u2192 \u5FE0\u5B9E 0 \u503C
                fill('stgSizeDocuments', fmt(byT.document));
                fill('stgSizeOther', fmt(otherBytes));   // \u914D\u989D\u57DF\u5269\u4F59\uFF08\u542B\u58C1\u7EB8/\u5B57\u4F53\u4EE5\u5916\u7684\u672A\u5F52\u7C7B\uFF09
                fill('stgSizeTrash', fmt(0));      // VFS \u65E0\u56DE\u6536\u7AD9\u5B9E\u73B0 \u2192 \u5FE0\u5B9E 0 \u503C
                fill('stgSizeSystem', fmt(sysBytes));    // __system \u5F52\u5C5E\uFF08\u58C1\u7EB8/\u5B57\u4F53/\u7CFB\u7EDF\u952E\uFF09
                fill('stgSizeTemp', fmt(byT.other));     // VFS \u672A\u5206\u7C7Bmime \u2192 \u4E34\u65F6\u6587\u4EF6\u53E3\u5F84\u6CE8\u8BB0
                // ---- \u4EE5\u4E0B Web \u6269\u5C55\u5361\uFF08\u94C1\u5F8B#2 \u4FDD\u7559\uFF09 ----
                var idbPct = s.idb.quota ? Math.min(100, (s.idb.usage / s.idb.quota) * 100) : 0;
                ov.innerHTML =
                  '<div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 32%));margin:14px 4px 8px;">Web \u6269\u5C55 \xB7 \u5B58\u50A8\u4ECB\u8D28\u660E\u7EC6\uFF08\u5408\u6CD5\u8D85\u8D8A\uFF09</div>' +
                  '<div class="md3-card" style="padding:16px 18px;margin-bottom:12px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#e2e2e9);"><span>localStorage</span><span>' + fmt(s.ls.total) + ' \xB7 ' + s.ls.keys + ' \u952E</span></div>' +
                    bar(s.ls.total / 5242880 * 100, 215) +
                    '<div style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin-top:6px;opacity:.8;">\u7EA6 5MB \u914D\u989D</div>' +
                  '</div>' +
                  '<div class="md3-card" style="padding:16px 18px;margin-bottom:14px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#e2e2e9);"><span>IndexedDB\uFF08\u542B\u58C1\u7EB8/\u5B57\u4F53\u6587\u4EF6\uFF09</span><span>' + (s.idb.available ? fmt(s.idb.usage) + (s.idb.quota ? ' / ' + fmt(s.idb.quota) : '') : '\u4E0D\u53EF\u7528') + '</span></div>' +
                    bar(idbPct, 155) +
                    '<div style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant,#9a9b9e);margin-top:6px;opacity:.8;">\u914D\u989D\u4E00\u822C\u4E3A\u78C1\u76D8\u53EF\u7528\u7A7A\u95F4\u7684 60%</div>' +
                  '</div>';
                if (!s.byOwner.length) { byOwnerBox.innerHTML = '<div style="text-align:center;padding:20px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u6682\u65E0\u6570\u636E</div>'; return; }
                var maxB = s.byOwner[0].bytes || 1;
                var rows = s.byOwner.map(function(o, i) {
                  return '<div style="padding:10px 2px 2px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:var(--md-typescale-body-small-size);color:var(--md-on-surface,#e2e2e9);"><span>' + esc(nameOf(o.owner)) + '</span><span style="color:var(--md-on-surface-variant,#9a9b9e);">' + fmt(o.bytes) + '</span></div>' +
                    bar(o.bytes / maxB * 100, (o.owner === '__system' ? 215 : (o.owner === '__other' ? 35 : 155 + i * 37) % 360)) +
                    '</div>';
                }).join('');
                byOwnerBox.innerHTML = '<div class="md3-card" style="padding:14px 18px 8px;margin-bottom:12px;"><div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 32%));margin-bottom:4px;">\u6309\u5E94\u7528\u5F52\u5C5E</div>' + rows + '</div>';
                var top = s.ls.items.slice(0, 8).map(function(it) {
                  return '<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 2px;border-bottom:1px solid var(--md-outline-variant);font-size:var(--md-typescale-body-small-size);">' +
                    '<span style="color:var(--md-on-surface-variant,#9a9b9e);word-break:break-all;">' + esc(it.key) + '</span>' +
                    '<span style="color:var(--md-on-surface,#e2e2e9);flex-shrink:0;">' + fmt(it.bytes) + '</span></div>';
                }).join('');
                topBox.innerHTML = '<div class="md3-card" style="padding:14px 18px;margin-bottom:12px;"><div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary,hsl(var(--md-h,215) 80% 32%));margin-bottom:2px;">\u5360\u7528\u6700\u5927\u7684 localStorage \u952E\uFF08\u524D 8\uFF09</div>' + (top || '<div style="padding:10px 0;color:var(--md-on-surface-variant,#9a9b9e);font-size:var(--md-typescale-body-small-size);">\u7A7A</div>') + '</div>';
              }).catch(function() {
                ov.innerHTML = '<div style="text-align:center;padding:30px 0;color:#ff8a8a;font-size:var(--md-typescale-body-small-size);">\u7EDF\u8BA1\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5</div>';
              });
            }
            document.getElementById('storageRefreshBtn').addEventListener('click', render);
            render();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 7) render();
            });
          })();
        `;
