export const DEVELOPER_PAGE_SCRIPT=`
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var dev = window.__devOptions;
            // v7.6\uFF1A\u7CFB\u7EDF\u7248\u672C\u884C\uFF08\u8BFB ../sw.js \u7684 geek-vN \u4E0E\u6784\u5EFA ID\uFF0C\u4E0E SW \u5929\u7136\u540C\u6E90\u540C\u6B65\uFF09
            function fillSysVer() {
              var line = document.getElementById('sysVerLine');
              if (!line || line._filled) return;
              fetch('../sw.js', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
                if (!line) return;
                // fix(v7.45)\uFF1A\u65E7\u6B63\u5219 /geek-vd+[-a-zA-Z]*/ \u53D6\u300C\u5168\u6587\u9996\u4E2A geek-v \u5B57\u6837\u300D\uFF0C\u65E2\u4F1A\u628A
                // \u7B56\u7565\u540D\u4E00\u5E76\u541E\u8FDB\uFF08'geek-v53-cacheFirst'\uFF0Cissue #5 img3\uFF09\uFF0C\u4E5F\u4F1A\u88AB\u4EFB\u4F55\u6CE8\u91CA\u91CC\u7684
                // \u540C\u5F62\u5B57\u7B26\u4E32\u547D\u4E2D\u3002\u73B0\u951A\u5B9A VERSION \u5E38\u91CF\u8D4B\u503C\u884C\u63D0\u53D6\uFF0C\u5929\u7136\u514D\u75AB\u6CE8\u91CA\u4E0E\u7B56\u7565\u540D\u3002
                var v = (t.match(/const VERSION = '([^']+)'/) || [''])[1];
                var b = (t.match(/BUILD_ID = '([a-z0-9]+)'/) || [])[1];
                // #223\uFF1A\u6784\u5EFA\u6CE8\u5165\u540E VERSION \u4E3A\u771F\u6E90\u7248\u672C\uFF1B\u6E90\u6811\u672A\u6784\u5EFA\u6001\u63D0\u53D6\u5230\u7684\u662F
                // __SW_VERSION__ \u5360\u4F4D\u7B26\uFF0C\u6620\u5C04\u4E3A dev \u5C55\u793A\uFF0C\u4E0D\u900F\u4F20\u53CC\u4E0B\u5212\u7EBF\u5316\u77F3\u3002
                if (v && v.indexOf('__') === 0) v = 'dev';
                if (v) { line.textContent = 'Android16 Geek \xB7 ' + v + (b ? ' \xB7 build ' + b : ''); line._filled = true; }
                else line.textContent = '\u7248\u672C\u4FE1\u606F\u4E0D\u53EF\u7528';
              }).catch(function () { if (line) line.textContent = '\u7248\u672C\u4FE1\u606F\u4E0D\u53EF\u7528'; });
            }
            fillSysVer();
            // v7.6\uFF1A\u68C0\u67E5\u66F4\u65B0 \u2014\u2014 \u89E6\u53D1 SW \u5B57\u8282\u5BF9\u6BD4\uFF1B\u6709\u65B0\u7248\u672C\u65F6\u6839\u58F3\u5C42\u4F1A\u81EA\u52A8\u6D6E\u73B0\u300C\u8F7B\u70B9\u91CD\u542F\u300D\u80F6\u56CA
            function bindCheckUpdate() {
              var btn = document.getElementById('devCheckUpdateBtn');
              if (!btn || btn._bound) return;
              btn._bound = true;
              btn.addEventListener('click', function () {
                if (window.showSystemToast) window.showSystemToast('\u6B63\u5728\u68C0\u67E5\u66F4\u65B0\u2026');
                if (!('serviceWorker' in navigator)) {
                  if (window.showSystemToast) window.showSystemToast('\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 Service Worker');
                  return;
                }
                navigator.serviceWorker.getRegistration().then(function (reg) {
                  if (!reg) {
                    if (window.showSystemToast) window.showSystemToast('Service Worker \u672A\u6CE8\u518C\uFF08\u5F00\u53D1\u73AF\u5883\uFF09');
                    return;
                  }
                  var found = false;
                  reg.addEventListener('updatefound', function () { found = true; }, { once: true });
                  Promise.resolve(reg.update()).catch(function () {}).then(function () {
                    setTimeout(function () {
                      if (!found && window.showSystemToast) window.showSystemToast('\u5DF2\u662F\u6700\u65B0\u7248\u672C');
                    }, 2500);
                  });
                }).catch(function () {
                  if (window.showSystemToast) window.showSystemToast('\u68C0\u67E5\u66F4\u65B0\u5931\u8D25');
                });
              });
            }
            bindCheckUpdate();
            function initOnce() {
              dev = window.__devOptions;
              if (!dev) return;
              var fps = document.getElementById('devFpsToggle');
              var na = document.getElementById('devNoAnimToggle');
              if (fps && !fps._bound) {
                fps._bound = true;
                (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(fps, dev.isFpsEnabled()); // #70
                fps.addEventListener('change', function() {
                  dev.setFpsEnabled(fps.checked);
                  if (window.showSystemToast) window.showSystemToast(fps.checked ? 'FPS \u60AC\u6D6E\u5C42\u5DF2\u5F00\u542F' : 'FPS \u60AC\u6D6E\u5C42\u5DF2\u5173\u95ED');
                });
              }
              if (na && !na._bound) {
                na._bound = true;
                (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(na, dev.isNoAnimEnabled()); // #70
                na.addEventListener('change', function() {
                  dev.setNoAnimEnabled(na.checked);
                  if (window.showSystemToast) window.showSystemToast(na.checked ? 'CSS \u52A8\u753B\u5DF2\u7981\u7528' : 'CSS \u52A8\u753B\u5DF2\u6062\u590D');
                });
              }
              // #322\uFF1A\u56FE\u6807\u6269\u6563/\u6536\u56DE\u6CE2\u6D6A\u573A\u5F00\u5173\uFF08\u9ED8\u8BA4\u5F00\uFF1B\u5173\u95ED\u6001\u5F00\u7A97\u96F6\u6CE2\u6D6A\u573A\uFF0C\u5176\u4F59\u52A8\u753B\u96F6\u53D8\u5316\uFF09
              var iw = document.getElementById('devIconWaveToggle');
              if (iw && !iw._bound && dev.setIconWaveEnabled) {
                iw._bound = true;
                (window.__setSwitchChecked||function(a,b){if(a)a.checked=!!b})(iw, dev.isIconWaveEnabled()); // #70
                iw.addEventListener('change', function() {
                  dev.setIconWaveEnabled(iw.checked);
                  if (window.showSystemToast) window.showSystemToast(iw.checked ? '\u56FE\u6807\u6CE2\u6D6A\u573A\u5DF2\u5F00\u542F' : '\u56FE\u6807\u6CE2\u6D6A\u573A\u5DF2\u5173\u95ED\uFF08\u5F00\u7A97\u4E0D\u518D\u6269\u6563\uFF09');
                });
              }
              // v7.18\uFF1A\u52A8\u753B\u500D\u7387\u6ED1\u6746 + \u5FEB\u6377\u6863\u4F4D\uFF08\u5B9E\u73B0\u4E8E animation-presets.js\uFF0C\u7ECF
              // __devOptions \u6865\u63A5\uFF1B\u5BF9\u6570\u523B\u5EA6 0.25x~3x\uFF0C1x \u6070\u843D\u5728\u6ED1\u6746\u4E2D\u6BB5\uFF09
              var spS = document.getElementById('devAnimSpeedSlider');
              var spF = document.getElementById('devAnimSpeedFill');
              var spT = document.getElementById('devAnimSpeedThumb');
              var spV = document.getElementById('devAnimSpeedVal');
              var chipWrap = document.getElementById('devAnimSpeedChips');
              if (spS && !spS._bound && dev.getAnimSpeed) {
                spS._bound = true;
                var SP_MIN = 0.25, SP_MAX = 3, SP_BASE = 12;
                var toT = function(v) { return Math.log(v / SP_MIN) / Math.log(SP_BASE); };
                var toV = function(t) { return SP_MIN * Math.pow(SP_BASE, t); };
                var fmt = function(v) { return (Math.round(v * 100) / 100) + '\\u00d7'; };
                var down = false;
                var curT = 0;
                var paint = function(v) {
                  var t = toT(Math.min(SP_MAX, Math.max(SP_MIN, v)));
                  curT = t;
                  if (window.__md3SliderSet) window.__md3SliderSet(spS, spF, spT, t, down);
                  spV.textContent = fmt(v) + (Math.abs(v - 1) < 0.005 ? ' \\u00b7 \u9ED8\u8BA4' : '');
                  if (chipWrap) {
                    var chips = chipWrap.querySelectorAll('[data-speed]');
                    for (var i = 0; i < chips.length; i++) {
                      var on = Math.abs(parseFloat(chips[i].getAttribute('data-speed')) - v) < 0.005;
                      chips[i].style.background = on ? 'var(--md-primary)' : 'transparent';
                      chips[i].style.color = on ? 'var(--md-on-primary, #fff)' : 'var(--md-on-surface)';
                      chips[i].style.borderColor = on ? 'var(--md-primary)' : 'var(--md-outline-variant)';
                    }
                  }
                };
                paint(dev.getAnimSpeed());
                var apply = function(v, quiet) {
                  var nv = dev.setAnimSpeed(v);
                  paint(nv);
                  if (!quiet && window.showSystemToast) window.showSystemToast('\u52A8\u753B\u500D\u7387\uFF1A' + fmt(nv));
                };
                var paintT = function(t, pressed) {
                  curT = t;
                  if (window.__md3SliderSet) window.__md3SliderSet(spS, spF, spT, t, pressed);
                };
                // v7.34 rAF \u5408\u5E27\uFF1A\u62D6\u62FD\u671F apply\uFF08\u542B localStorage \u5199 + \u5F39\u7C27\u70ED\u66F4\u65B0\uFF09
                // \u968F\u4E8B\u4EF6\u7387\u76F4\u8C03 \u2192 \u6BCF\u5E27\u81F3\u591A\u4E00\u6B21\uFF1B\u672B\u4E8B\u4EF6\u539F\u5219\u4FDD\u8BC1\u843D\u70B9\u4E0D\u4E22
                // v7.38\uFF1Atransform \u9A71\u52A8\uFF1Bv7.39 \u6865\u5185\u7EDF\u4E00\u53CC\u6BB5\u95F4\u9699\u51E0\u4F55 + \u523B\u5EA6\u70B9\u8DDF\u968F
                var spRaf = 0, spLastE = null;
                var spPaint = function() {
                  spRaf = 0;
                  var e = spLastE; spLastE = null;
                  if (!e) return;
                  var r = spS.getBoundingClientRect();
                  var t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
                  paintT(t, down);
                  apply(toV(t), true);
                };
                var update = function(e) {
                  spLastE = e;
                  if (!spRaf) spRaf = requestAnimationFrame(spPaint);
                };
                spS.onpointerdown = function(e) { down = true; spS.classList.add('is-dragging'); try { spS.setPointerCapture(e.pointerId); } catch (err) {} update(e); };
                spS.onpointermove = function(e) { if (down) update(e); };
                spS.onpointerup = spS.onpointercancel = function(e) {
                  if (down) {
                    down = false;
                    spS.classList.remove('is-dragging');
                    paintT(curT, false); // v7.39 \u843D\u5B9A\u91CD\u7ED8 + \u6062\u590D CSS \u8FC7\u6E21\uFF08\u7EC8\u503C\u5E73\u6ED1\u5438\u9644\uFF09
                  }
                  try { spS.releasePointerCapture(e.pointerId); } catch (err) {}
                  if (window.showSystemToast) window.showSystemToast('\u52A8\u753B\u500D\u7387\uFF1A' + fmt(dev.getAnimSpeed()));
                };
                if (window.__md3SliderWatch) window.__md3SliderWatch(spS, function() { paint(dev.getAnimSpeed()); });
                if (chipWrap) {
                  var chips2 = chipWrap.querySelectorAll('[data-speed]');
                  for (var ci = 0; ci < chips2.length; ci++) {
                    (function (chip) {
                      chip.addEventListener('click', function () {
                        apply(parseFloat(chip.getAttribute('data-speed')), false);
                      });
                    })(chips2[ci]);
                  }
                }
              }
              var reset = document.getElementById('devResetLayoutBtn');
              if (reset && !reset._bound) {
                reset._bound = true;
                reset.addEventListener('click', function() {
                  if (confirm('\u786E\u5B9A\u91CD\u7F6E\u684C\u9762\u5E03\u5C40\uFF1F\\n\u56FE\u6807\u6392\u5217\u4E0E\u5DF2\u5378\u8F7D\u8BB0\u5F55\u5C06\u6062\u590D\u9ED8\u8BA4\uFF0C\u5E94\u7528\u6570\u636E\u4E0D\u53D7\u5F71\u54CD\u3002')) dev.resetDesktopLayout();
                });
              }
              var wipe = document.getElementById('devWipeDataBtn');
              if (wipe && !wipe._bound) {
                wipe._bound = true;
                wipe.addEventListener('click', function() {
                  if (confirm('\u786E\u5B9A\u6E05\u7A7A\u5168\u90E8\u6570\u636E\uFF1F\\nlocalStorage\u3001IndexedDB\u3001\u7F13\u5B58\u4E0E Service Worker \u5C06\u5168\u90E8\u6E05\u9664\u3002')) {
                    if (confirm('\u6700\u540E\u786E\u8BA4\uFF1A\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\uFF08\u7B49\u4E8E\u6062\u590D\u51FA\u5382\uFF09\uFF01\\n\u5EFA\u8BAE\u5148\u5230\u300C\u5907\u4EFD\u4E0E\u6062\u590D\u300D\u5BFC\u51FA\u6570\u636E\u3002')) dev.wipeAllData();
                  }
                });
              }
            }
            initOnce();
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 8) initOnce();
            });
          })();
        `;
