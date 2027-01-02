export const WALLPAPER_SOURCE_PAGE_SCRIPT=`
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
            // fix(v7.37 \u5168\u91CF\u5BA1\u8BA1)\uFF1A\u61D2\u6FC0\u6D3B \u2014\u2014 page-stack \u9996\u5F00\u4F1A\u628A\u5168\u90E8\u5B50\u9875 content \u4E0E
            // script \u4E00\u6B21\u6027\u6CE8\u5165\u6267\u884C\uFF1B\u65E7\u7248 init() \u7ACB\u5373\u8DD1 __initWallpaperPage \u2192 \u52A8\u6001
            // \u58C1\u7EB8\u7F29\u7565\u56FE\u540C\u6B65\u4E32\u884C\u7ED8\u5236\uFF0C\u53D6\u8BC1\u5B9E\u9524\u628A\u300C\u6253\u5F00\u8BBE\u7F6E\u300D\u62D6\u6210 4.8 \u79D2\u957F\u4EFB\u52A1\u3002
            // \u73B0\u5728\u9996\u5F00\u96F6\u6E32\u67D3\uFF0C\u7528\u6237\u9996\u6B21\u771F\u6B63\u63A8\u5165\u672C\u9875\uFF08pageIdx===13\uFF09\u65F6\u624D\u521D\u59CB\u5316\u3002
            bindDoc('settings', 'app-page-active', function(e) {
              if (e.detail && e.detail.appId === 'settings' && e.detail.pageIdx === 13) init();
            });
          })();
        `;
