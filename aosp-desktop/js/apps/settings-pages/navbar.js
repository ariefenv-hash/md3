// ==================== settings-pages/navbar.js — 系统导航页：方式开关 + 位置三档（NAVBAR_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + NAVBAR_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const NAVBAR_PAGE_SCRIPT = `
          // 系统导航页：方式开关 + 位置三档（window.__navBar 由 nav-bar.js 桥接）
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            /* 矢量图标（v11.50 #88 路线 A：与 nav-bar.js 同源——AOSP ic_sysbar_*.xml
               权威 pathData 逐字，viewBox 20 · fill currentColor 实心，stroke 线稿退役） */
            function navIcon(key, size) {
              var P = {
                back: '<path d="M15.5417 1.66669C15.1833 1.66669 14.8417 1.76669 14.5333 1.94169L3.21667 8.74169C2.775 9.00002 2.5 9.48335 2.5 10C2.5 10.5167 2.775 11 3.21667 11.2584L14.5333 18.05C14.8417 18.2334 15.1833 18.325 15.5417 18.325C16.625 18.325 17.5 17.45 17.5 16.3667V3.62502C17.5 2.54169 16.625 1.66669 15.5417 1.66669Z"/>',
                home: '<path d="M10.0001 18.3334C5.40008 18.3334 1.66675 14.6 1.66675 10C1.66675 5.40002 5.40008 1.66669 10.0001 1.66669C14.6001 1.66669 18.3334 5.40002 18.3334 10C18.3334 14.6 14.6001 18.3334 10.0001 18.3334Z"/>',
                recents: '<path d="M4.47634 2.5H15.5241C16.6164 2.5 17.5002 3.38382 17.5002 4.4761V15.5239C17.5002 16.6162 16.6164 17.5 15.5241 17.5H4.47634C3.38407 17.5 2.50024 16.6162 2.50024 15.5239V4.4761C2.50024 3.38382 3.38407 2.5 4.47634 2.5Z"/>'
              };
              return '<svg viewBox="0 0 20 20" width="' + size + '" height="' + size + '" aria-hidden="true" style="display:block">' +
                '<g fill="currentColor">' + P[key] + '</g></svg>';
            }
            var MODES = [
              { id: 'gesture', name: '手势导航', badge: '默认',
                icon: '<svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true" style="display:block">' +
                  '<path d="M24 41V9M13.5 19.5 24 9l10.5 10.5" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                desc: '底部上滑关闭应用 / 唤出多任务、两侧边缘滑动返回；沉浸全屏无按键。' },
              { id: 'three', name: '三键导航', badge: '融合模式',
                icon: '<span style="display:flex;align-items:center;gap:4px;">' +
                  navIcon('back', 14) + navIcon('home', 14) + navIcon('recents', 14) + '</span>',
                desc: '新矢量三键悬浮底部；手势依旧可用 —— 长按主屏键 1 秒可左右拖动整条导航栏。' },
            ];
            var POS = [
              { id: 'left', name: '居左' },
              { id: 'center', name: '居中' },
              { id: 'right', name: '居右' },
            ];
            function render() {
              var listEl = document.getElementById('navModeList');
              var posSection = document.getElementById('navPosSection');
              var posList = document.getElementById('navPosList');
              /* v11.50 #112：音量面板侧偏好渲染（独立于三键导航开关——面板不依赖导航栏形态；
                 uiv radio 同构；持久化键 = aosp/volume-position.js VOLUME_SIDE_STORE_KEY） */
              var vsideList = document.getElementById('navVolSideList');
              if (vsideList) {
                var vscur = 'right';
                try { vscur = localStorage.getItem('aosp-desktop:volume-side') || 'right'; } catch (e2) {}
                var VSIDES = [
                  { id: 'right', name: '右侧（默认）' },
                  { id: 'left', name: '左侧' }
                ];
                vsideList.innerHTML = VSIDES.map(function(s) {
                  var active = s.id === vscur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-vside-id="' + s.id + '" role="button" tabindex="0" aria-label="音量面板侧 ' + s.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-vside" value="' + s.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + s.name + '</span>' +
                    '</label>';
                }).join('');
              }
              if (!listEl || !window.__navBar) return;
              var enabled = window.__navBar.enabled();
              listEl.innerHTML = MODES.map(function(m) {
                var active = (m.id === 'three') === enabled;
                return '<div class="nav-mode-card" data-mode-id="' + m.id + '" role="button" tabindex="0" aria-label="导航方式 ' + m.name + '"' +
                  ' style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
                  'background:var(--md-surface-container,#232529);border:1.5px solid ' + (active ? 'hsl(var(--md-h,215) 85% 60%)' : 'transparent') + ';' +
                  'box-shadow:' + (active ? '0 0 0 1px hsl(var(--md-h,215) 85% 60% / .35), 0 4px 14px hsl(var(--md-h,215) 85% 45% / .18)' : 'none') + ';">' +
                  '<div style="width:42px;height:42px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;' +
                  'color:' + (active ? 'hsl(var(--md-h,215) 85% 72%)' : 'var(--md-on-surface-variant,#9a9b9e)') + ';' +
                  'background:' + (active ? 'hsl(var(--md-h,215) 80% 55% / .22)' : 'var(--md-surface-container-high,#2f3136)') + ';">' + m.icon + '</div>' +
                  '<div style="flex:1;min-width:0;">' +
                  '<div style="font-size:15px;font-weight:600;color:var(--md-on-surface);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + m.name +
                  '<span style="font-size:10px;font-weight:600;color:' + (active ? 'hsl(var(--md-h,215) 85% 65%)' : 'var(--md-on-surface-variant,#9a9b9e)') + ';background:rgba(255,255,255,0.07);padding:2px 8px;border-radius:999px;">' + m.badge + '</span>' +
                  (active ? '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:hsl(var(--md-h,215) 85% 60%);flex:none;" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>' : '') +
                  '</div>' +
                  '<div style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">' + m.desc + '</div>' +
                  '</div>' +
                  '</div>';
              }).join('');
              if (posSection) posSection.style.display = enabled ? 'block' : 'none';
              if (enabled && posList) {
                var cur = window.__navBar.pos();
                /* Uiverse 缝合：拟物物理单选组（源：uiverse.io/m1her/splendid-rat-12，MIT）
                   改造：类名 uiv-nav-radio- 前缀；选中态用类驱动（不用 :has，兼容性更稳）；
                   色值接 --md-h 动态令牌，明暗双模式样式见 pixel-features.css 末尾 */
                posList.innerHTML = POS.map(function(p) {
                  var active = p.id === cur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-pos-id="' + p.id + '" role="button" tabindex="0" aria-label="三键栏位置 ' + p.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-pos" value="' + p.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + p.name + '</span>' +
                    '</label>';
                }).join('');
              }
              /* v9.94 #107：导航栏附加音量键三态（aosp/navbar-volume-keys.js 判定表；
                 单选组同款 uiv 范式零新样式块） */
              var vkeysSection = document.getElementById('navVkeysSection');
              var vkeysList = document.getElementById('navVkeysList');
              if (vkeysSection) vkeysSection.style.display = enabled ? 'block' : 'none';
              if (enabled && vkeysList && window.__navBar.volumeKeys) {
                var vcur = window.__navBar.volumeKeys();
                var VMODES = [
                  { id: 'default', name: '默认（移动端显示）' },
                  { id: 'on', name: '开启' },
                  { id: 'off', name: '关闭' }
                ];
                vkeysList.innerHTML = VMODES.map(function(m) {
                  var active = m.id === vcur;
                  return '<label class="uiv-nav-radio-label' + (active ? ' uiv-nav-radio-on' : '') + '" data-vkey-id="' + m.id + '" role="button" tabindex="0" aria-label="导航栏附加音量键 ' + m.name + '">' +
                    '<input class="uiv-nav-radio-input" type="radio" name="uiv-nav-vkeys" value="' + m.id + '"' + (active ? ' checked' : '') + ' />' +
                    '<span class="uiv-nav-radio-text">' + m.name + '</span>' +
                    '</label>';
                }).join('');
              }
            }
            bindDoc('settings', 'click', function(e) {
              var modeCard = e.target && e.target.closest && e.target.closest('.nav-mode-card');
              if (modeCard && modeCard.isConnected && window.__navBar) {
                window.__navBar.setEnabled(modeCard.dataset.modeId === 'three');
                render();
                return;
              }
              var posChip = e.target && e.target.closest && e.target.closest('.uiv-nav-radio-label');
              if (posChip && posChip.isConnected && posChip.dataset.posId && window.__navBar) {
                window.__navBar.setPos(posChip.dataset.posId);
                render();
                return;
              }
              /* v9.94 #107：附加音量键三态切换（posId/vkeyId 双 dataset 区分两组单选） */
              var vkeyChip = e.target && e.target.closest && e.target.closest('[data-vkey-id]');
              if (vkeyChip && vkeyChip.isConnected && window.__navBar.setVolumeKeys) {
                window.__navBar.setVolumeKeys(vkeyChip.dataset.vkeyId);
                render();
                return;
              }
              /* v11.50 #112：音量面板侧切换——写真源 + volume-side-changed 事件
                 （volume-dialog 可见期即时重判落位；navbar-changed 同构惯例） */
              var vsideChip = e.target && e.target.closest && e.target.closest('[data-vside-id]');
              if (vsideChip && vsideChip.isConnected) {
                try { localStorage.setItem('aosp-desktop:volume-side', vsideChip.dataset.vsideId); } catch (e3) {}
                window.dispatchEvent(new CustomEvent('volume-side-changed', { detail: { side: vsideChip.dataset.vsideId } }));
                render();
              }
            });
            bindDoc('settings', 'keydown', function(e) {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              var card = e.target && e.target.closest && (e.target.closest('.nav-mode-card') || e.target.closest('.uiv-nav-radio-label'));
              if (card && card.isConnected) { e.preventDefault(); card.click(); }
            });
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 12) render();
            });
            render();
          })();
        `;
