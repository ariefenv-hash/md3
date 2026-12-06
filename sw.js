/* ==================== sw.js — 安卓16极客 Service Worker ====================
 * 策略（Vite 构建版 · cacheFirst 缓存优先）：
 *  - 为何改为 cacheFirst：接入 Vite 构建后，JS/CSS 产物文件名携带内容哈希
 *    （如 main-Bx9k2q.js），内容一变 URL 必变 → 「缓存命中 = 最新版本」，
 *    cacheFirst 可以零网络等待、离线秒开，同时永不出现缓存与代码不一致
 *  - 版本迭代机制：每次构建时 vite.config.js 的 copyStaticAndPrecache 插件会把
 *    本文件中的 __BUILD_ID__ 替换为本次构建 id → sw.js 字节内容变化 → 浏览器
 *    byte-diff 检测到 SW 更新 → 重新 install 全量预缓存新产物 → activate 清理旧缓存
 *  - install：读取构建期生成的 precache-manifest.json，用 {cache:'reload'} 分批
 *    预缓存全部产物（绕过 HTTP 缓存，保证缓存的字节与服务器真实内容一致）；
 *    单个失败不阻断安装（Promise.allSettled）。2026-12-06 性能/稳定性：旧实现把
 *    清单全部条目一次性并发，浏览器每域连接上限下其余请求长时间排队，弱网下
 *    排队超时即计入失败 → 零失败激活门把更新永久卡在 waiting；同时瞬时创建全部
 *    Request/Promise 抬高内存峰值。改为固定小批串行推进：条目全集、失败统计、
 *    v9.04(#151) 零失败激活门与首次安装降级语义逐项不变，仅削平并发洪峰。
 *    仅预缓存零失败才 skipWaiting 接管；部分失败保持 waiting（旧完整版本继续服务，
 *    广播 SW_PRECACHE_PARTIAL 供页面抑制更新胶囊）
 *  - activate：删除所有历史旧缓存（aosp-sim-cache- 初代 / zeekr-cache- 误植代 / geek-cache- 旧版本，排除当前），clients.claim() 立即接管
 *  - fetch：仅拦截同源 GET；cacheFirst —— 命中缓存直接响应；未命中回源并回填缓存；
 *    回源失败时导航请求回退应用外壳（离线可打开页面），其余返回 503
 *  - 非 200 响应与 chrome-extension 等特殊协议一律不处理
 */

/* fix(v7.45)：策略名曾被写进版本号（'geek-v53-cacheFirst'），设置页「系统版本」随之显示
 * 成 geek-v53-cacheFirst（issue #5 img3）。版本号回归纯语义化 geek-v54，策略归属注释。 */
// #223 版本单一真源构建注入：VERSION 占位符由 vite copyStaticAndPrecache 在构建期从
// package.json 的 version 字段归一为 vX.YZ 展示形替换（与 __BUILD_ID__ 同管线）。
// 历史化石：本行曾硬编码 'geek-v100'（自 v7.91 起冻结不再滚动），设置页「系统版本」
// 因此长期显示 v100 与真实版本脱钩——本议题实证病灶，现已接回真源。
const VERSION = '__SW_VERSION__';
// 构建指纹：构建时被 vite 插件替换为实际 id（如 'm3x9q2'），便于排查线上正在运行的 SW 版本
const BUILD_ID = '__BUILD_ID__';
// fix(P3)：CACHE_NAME 纳入 BUILD_ID —— 旧实现所有构建共用同一个 cache 名，
// activate 清理逻辑（k !== CACHE_NAME）永远没有可清理对象，旧哈希产物
//（desktop-OLDHASH.js 等）在缓存里无限堆积成死条目。现在每次构建独立缓存，
// activate 时旧构建的整个缓存桶被整体删除（预缓存清单已保证新桶完整覆盖所需资源）。
const CACHE_NAME = `geek-cache-${VERSION}-${BUILD_ID}`;
// v9.04(#151)：本 SW 实例的预缓存完整性标记 —— install 段写入，message 段的
// SKIP_WAITING 闸读取。waiting 状态的 SW 实例存活期间模块状态持久，闸有效。
let installVerified = false;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      let failed = 0, total = 0;
      try {
        // cache:'reload' 强制绕过 HTTP 缓存，确保预缓存进来的就是本次构建的真实最新内容
        const manifestRes = await fetch(new Request('precache-manifest.json', { cache: 'reload' }));
        const manifest = await manifestRes.json();
        const files = Array.isArray(manifest.files) ? manifest.files : [];
        total = files.length;
        // 固定小批串行推进：单条失败只记录、不阻断整体安装（是否接管由下方激活门裁决）。
        // 与旧的一次性全量并发相比，峰值并发被钉在批大小上，失败统计与全集覆盖不变。
        const PRECACHE_BATCH_SIZE = 8;
        const results = [];
        for (let i = 0; i < files.length; i += PRECACHE_BATCH_SIZE) {
          const batch = files.slice(i, i + PRECACHE_BATCH_SIZE);
          const settled = await Promise.allSettled(
            batch.map((url) => cache.add(new Request(url, { cache: 'reload' })))
          );
          results.push(...settled);
        }
        failed = results.filter((r) => r.status === 'rejected').length;
        installVerified = failed === 0;
        console.log(`[SW] 版本 ${VERSION} 构建 ${BUILD_ID} 预缓存完成：${total - failed}/${total}`);
      } catch (err) {
        // 清单读取失败（如旧部署无此文件）不阻断安装：运行期 cacheFirst 仍会按需回填缓存；
        // 但更新场景（旧 SW 在位）不再无条件接管 —— 完整性未知时旧完整缓存优先（#151）
        console.warn('[SW] precache-manifest.json 读取失败，降级为运行期按需缓存', err);
        installVerified = !self.registration.active;
      }
      // v9.04(#151) 全有或全无激活门：旧实现 allSettled 吞掉单条失败后无条件
      // skipWaiting → activate 整桶删除旧缓存 → 弱网下「缺 N 条的新缓存」顶掉
      // 「完整的旧缓存」，cacheFirst 未命中回源再遇网络抖动 = 对应表面崩死
      //（用户实证「老是有崩溃」，部署越勤越频繁）。现在仅零失败才接管；
      // 首次安装（registration.active 为空，无旧版可保）维持放行，保住运行期按需缓存降级语义。
      const prevActive = !!self.registration.active;
      if (installVerified || !prevActive) {
        await self.skipWaiting();
      } else {
        // 部分失败且旧版在位：保持 waiting，不接管、不触发旧缓存清理；
        // 广播页面抑制更新胶囊；下次访问 / 90s update() 自动重试补齐后照常浮现
        console.warn(`[SW] 预缓存不完整（${total - failed}/${total}），保持旧版本服务，本 SW 不激活`);
        try {
          const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          cs.forEach((c) => c.postMessage({ type: 'SW_PRECACHE_PARTIAL', failed, total, build: BUILD_ID }));
        } catch (e) { /* 广播失败不影响门控本身 */ }
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      // 清理历史版本缓存（aosp-sim-cache- 初代 / zeekr-cache- 误植代 / geek-cache- 旧版本），只保留当前 CACHE_NAME
      await Promise.all(
        keys.filter((k) => (k.startsWith('geek-cache-') || k.startsWith('zeekr-cache-') || k.startsWith('aosp-sim-cache-')) && k !== CACHE_NAME).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

/** 缓存优先：命中直接响应（零网络等待、离线秒开）；未命中回源并回填缓存 */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);

  // 1) 先查缓存；导航请求（HTML）未命中时再放宽 query 容错匹配一次
  //    （兼容 /?nolock=1 之类带参数打开页面的场景；哈希命名的静态资源无需容错）
  const cached =
    (await cache.match(request)) ||
    (request.mode === 'navigate' ? await cache.match(request, { ignoreSearch: true }) : undefined);
  if (cached) return cached;

  // 2) 缓存未命中 → 回源
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.status === 200 && fresh.type !== 'opaque') {
      // fix(v7.20) 防缓存投毒：跳过「响应 URL 与请求路径不一致」的回填。
      // fetch 默认跟随重定向（redirect:'follow'），跟随后的 Response.url 是最终 URL，
      // 若直接以原始请求 URL 为键入缓存，重定向目标的内容会被永久钉在旧路径下 ——
      // 旧路径后续命中即呈现错位文档（issue #2 白底板链路的一环：错误 base 的宿主
      // 文档由此续命）。正确语义：重定向内容留给重定向去解析，缓存只存路径一致的响应。
      let pathMismatch = false;
      try {
        if (fresh.url && request.url) {
          const fu = new URL(fresh.url);
          const ru = new URL(request.url);
          pathMismatch = fu.pathname !== ru.pathname;
        }
      } catch (e) { /* URL 解析异常按一致处理（不阻断缓存） */ }
      if (!pathMismatch) {
        // 回填缓存：写失败（如存储配额）吞掉异常，不影响本次响应
        cache.put(request, fresh.clone()).catch(() => {});
      }
    }
    return fresh;
  } catch (err) {
    // 3) 离线兜底：导航请求回退到应用外壳，保证离线仍能打开页面
    //    相对路径以 sw.js 所在目录为基准解析 —— 域名根路径与 GitHub Pages
    //    项目子路径（/<repo>/）部署下均能正确命中
    if (request.mode === 'navigate') {
      const shell = (await cache.match('index.html')) || (await cache.match('aosp-desktop/index.html'));
      if (shell) return shell;
    }
    return new Response('离线且无缓存', { status: 503, statusText: 'Offline' });
  }
}

// fix(v7.37 全量审计)：跨源视觉资产（Google Fonts CSS/woff2）运行期缓存 ——
// 功能级第三方库已全部本地化（vendor/），页面仍保留的跨源只剩字体与素材图；
// 字体属「在线访问一次、离线保形」的静态资产，CacheFirst 后离线不再回退系统字体。
// 仅白名单两个字体域：css2 API 与 gstatic 字体文件均稳定带版本化 URL，内容不变。
const FONT_CACHE_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

async function crossOriginFontCacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    // no-cors 模式（<link> 默认）得到 opaque 响应：status 0 合法，体可回放给页面
    const ok = fresh && (fresh.status === 200 || fresh.type === 'opaque');
    if (ok) cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch (err) {
    return new Response('/* 字体离线且无缓存 */', { status: 503, headers: { 'Content-Type': 'text/css' } });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  // 跨源：仅拦截 Google Fonts 两域做 CacheFirst；其余跨源（数据 API 等）透传
  if (url.origin !== self.location.origin) {
    if (url.protocol === 'https:' && FONT_CACHE_HOSTS.has(url.hostname)) {
      event.respondWith(crossOriginFontCacheFirst(req));
    }
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // v7.52 安装包路由：优先于 cacheFirst（包内容只存在 IndexedDB，不进 HTTP 缓存层）
  const pkgMatch = url.pathname.match(PKG_ROUTE);
  if (pkgMatch) {
    event.respondWith(servePackage(pkgMatch[1], pkgMatch[2]));
    return;
  }

  event.respondWith(cacheFirst(req));
});

// 页面可主动发送 { type: 'SKIP_WAITING' } 消息，让新 SW 立即跳过等待接管页面
self.addEventListener('message', (event) => {
  // v9.04(#151)：完整性闸 —— 未验证预缓存完整的 SW 无视接管请求，
  // 防更新胶囊/脚本路径把半成品版本推上激活位（激活即删旧完整缓存桶）
  if (event.data && event.data.type === 'SKIP_WAITING') {
    if (installVerified) self.skipWaiting();
    else console.warn('[SW] SKIP_WAITING 被拒：本 SW 预缓存未验证完整（#151 激活门）');
  }
  // v7.52 安装包：页面侧安装/卸载/覆盖后通知 SW 清空包记录内存缓存（下次请求重读 IDB）
  if (event.data && event.data.type === 'PKG_CHANGED') {
    try { pkgMemCache.clear(); } catch (e) {}
  }
});

// ==================== v7.52 安装包托管（/pkg/<appId>/<path> → IndexedDB） ====================
//
// 安装包（pkg-）应用的网页内容不存在于服务器磁盘，安装时整体存入 IndexedDB
//（库名 md3-installer，与页面侧 js/pkg/pkg-store.js 同库同 schema）。
// SW 以虚拟路径对外供文件：
//   - 相对路径引用（css/js/img）天然按 /pkg/<appId>/… 解析 → 包内任意目录结构零改写可用
//   - text/html 响应注入 pkg-sdk.js（沙箱 iframe 无法被宿主注入 SDK，见 pkg-sdk.js）
//   - Access-Control-Allow-Origin: * —— opaque origin 里包内 fetch/xhr 自己资源属跨源，
//     无 ACAO 会被 CORS 拦截
//
// 路由安全：强制三段式 /pkg/<appId>/<rest>（rest 非空）—— 源码版模块目录
// aosp-desktop/js/pkg/*.js（无第三段）不会被误拦；appId 字符集在安装期已钳制
//（[a-z0-9][a-z0-9._-]*），无注入面。
const PKG_ROUTE = /\/pkg\/([a-z0-9][a-z0-9._-]*)\/(.+)$/;
const PKG_MEM_LIMIT = 12;
const pkgMemCache = new Map(); // appId → 记录（LRU 语义：set 后超限删最老键）

function pkgIdbOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('md3-installer', 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('installed')) d.createObjectStore('installed', { keyPath: 'appId' });
      if (!d.objectStoreNames.contains('pending')) d.createObjectStore('pending', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('pkg IDB open failed'));
  });
}

// fix(v7.60)：读毕即关连接 —— 旧实现每个缓存未命中请求都开一条新 IDB 连接且永不
// 关闭（连接随请求数净增），长期驻留的 SW 累积泄漏；连接堆积在部分内核上会拖慢
// 后续 open/事务（用户端「多刷新几遍才好」的瞬态 404 嫌疑之一）。
async function pkgIdbGetInstalled(appId) {
  const d = await pkgIdbOpen();
  try {
    return await new Promise((resolve, reject) => {
      const t = d.transaction('installed', 'readonly');
      const req = t.objectStore('installed').get(appId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('pkg IDB get failed'));
    });
  } finally {
    try { d.close(); } catch (e) {}
  }
}

// fix(v7.60)：IDB 瞬态故障重试 —— 旧实现读库抛错一律当「记录不存在」返回 null →
// 404，与真实缺失不可区分且不可自愈。现在：抛错后隔 120ms 重试一次，仍失败则向
// servePackage 抛出（由其转 503，页面侧自愈层会识别并重载 iframe）。
async function pkgGetRecord(appId) {
  if (pkgMemCache.has(appId)) return pkgMemCache.get(appId);
  for (let attempt = 0; ; attempt++) {
    try {
      const rec = await pkgIdbGetInstalled(appId);
      if (rec) {
        pkgMemCache.set(appId, rec);
        if (pkgMemCache.size > PKG_MEM_LIMIT) {
          const oldest = pkgMemCache.keys().next().value;
          pkgMemCache.delete(oldest);
        }
      }
      return rec;
    } catch (e) {
      if (attempt > 0) throw e;
      await new Promise((r) => setTimeout(r, 120));
    }
  }
}

/** 包内路径 → Content-Type（与 js/pkg/pkg-manifest.js PKG_MIME 保持同值；SW 无法 import ESM） */
function pkgMime(path) {
  const ext = path.split('.').pop().toLowerCase();
  const table = {
    html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8',
    css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
    json: 'application/json; charset=utf-8', map: 'application/json; charset=utf-8',
    txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8', csv: 'text/csv; charset=utf-8',
    svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', bmp: 'image/bmp',
    woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
    wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac',
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', wasm: 'application/wasm',
  };
  return table[ext] || 'application/octet-stream';
}

/** 沙箱 iframe 无法被宿主注入 SDK → 在 HTML 文档 <head> 最前注入 pkg-sdk.js */
function pkgInjectSDK(html) {
  let sdkURL;
  try { sdkURL = new URL('aosp-desktop/js/pkg-sdk.js', self.registration.scope).href; }
  catch (e) { sdkURL = '/aosp-desktop/js/pkg-sdk.js'; }
  const tag = '<script src="' + sdkURL + '"></script>';
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + tag);
  return tag + html;
}

/** 包内 HTML 的内容安全策略（fix v7.60 放行 https CDN）：
 * 旧版仅 self/data/blob：包内引用的任何 CDN（jsdelivr/unpkg/google fonts 等）一律被拦，
 * 而同一网页直接从文件管理器/浏览器打开却正常 —— 用户实证的「部分 CDN 链接加载失败」。
 * 现放行 https:（含 http: 图片/媒体 —— 混合内容策略仍会在 https 页面自动拦 http），
 * 同源信任模型不变：包安装时已经过扩展名白名单与体量钳制，与真机侧载同级信任。
 * 内联与 eval 仍放行（网页包常态）。 */
const PKG_HTML_CSP = "default-src 'self' https: data: blob:; " +
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob:; " +
  "style-src 'self' 'unsafe-inline' https: data: blob:; " +
  "img-src 'self' https: http: data: blob:; " +
  "media-src 'self' https: http: data: blob:; " +
  "font-src 'self' https: http: data: blob:; " +
  "connect-src 'self' https: wss: data: blob:;";

async function servePackage(appId, rawPath) {
  let path = rawPath;
  try { path = decodeURIComponent(rawPath); } catch (e) { /* 保留原串 */ }
  if (path.endsWith('/')) path += 'index.html';
  if (path.includes('..') || path.includes('\0')) return pkg404(appId, rawPath);

  let rec;
  try {
    rec = await pkgGetRecord(appId);
  } catch (e) {
    // fix(v7.60)：存储瞬态故障 ≠ 记录缺失 —— 返回 503（页面自愈层会重载），不再伪装成 404
    return pkg503(appId, path);
  }
  if (!rec || !Array.isArray(rec.files)) return pkg404(appId, path);
  const file = rec.files.find((f) => f.path === path);
  if (!file) return pkg404(appId, path);

  const mime = pkgMime(path);
  const headers = {
    'Content-Type': mime,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  };
  if (mime.startsWith('text/html')) {
    headers['Content-Security-Policy'] = PKG_HTML_CSP;
    let html = '';
    try { html = await file.blob.text(); } catch (e) { return pkg404(appId, path); }
    return new Response(pkgInjectSDK(html), { status: 200, headers });
  }
  return new Response(file.blob, { status: 200, headers });
}

function pkg404(appId, path) {
  return new Response(JSON.stringify({ error: 'package file not found', appId, path }), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// fix(v7.60)：包存储层瞬态故障（IDB 打开/事务失败）的可重试信号 —— 页面侧自愈层
// 识别该响应体会自动重载 iframe，不再需要用户手动刷新。
function pkg503(appId, path) {
  return new Response(JSON.stringify({ error: 'package service unavailable', appId, path }), {
    status: 503,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
