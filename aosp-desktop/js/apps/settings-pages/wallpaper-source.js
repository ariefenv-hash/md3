// ==================== settings-pages/wallpaper-source.js — 选择壁纸来源页：入口初始化（WALLPAPER_SOURCE_PAGE_SCRIPT 单源真身 · #284 续批 P2′） ====================
//
// P2′ 等价搬迁：内联 <script> 脚本文本自 settings.js 整体搬迁至此，G2 单源桥接禁双轨。
// 运行语义零漂移：settingsApp 页注册表 `<script>` + WALLPAPER_SOURCE_PAGE_SCRIPT + `</script>` 拼接面
// 与搬迁前模板逐字节一致（DOM/文案/顺序/id/data-* 契约不变）。
// 真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md（无完整真源时只做等价搬迁）。

export const WALLPAPER_SOURCE_PAGE_SCRIPT = `
          (function() {
            var bindDoc = window.__bindAppDocListener ? function(t, f, o) { window.__bindAppDocListener(t, f, o); } : function(t, f, o) { document.addEventListener(f, o); };
            var inited = false;
            function init() {
              if (inited) return;
              var box = document.getElementById('settingsWallpaperContainer');
              if (box && window.__initWallpaperPage) {
                inited = true;
                window.__initWallpaperPage(box);
              }
            }
            // fix(v7.37 全量审计)：懒激活 —— page-stack 首开会把全部子页 content 与
            // script 一次性注入执行；旧版 init() 立即跑 __initWallpaperPage → 动态
            // 壁纸缩略图同步串行绘制，取证实锤把「打开设置」拖成 4.8 秒长任务。
            // 现在首开零渲染，用户首次真正推入本页（pageIdx===13）时才初始化。
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 13) init();
            });
          })();
        `;
