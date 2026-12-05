/* ==================== vite.config.js — Vite 构建配置 ====================
 * 目标：
 *  1. 双 HTML 入口：根壳 index.html + 桌面主文档 aosp-desktop/index.html
 *     （桌面文档的 10 个 CSS 与 js/main.js 的 ES Module 依赖链会被打包为
 *       dist/assets/ 下带内容哈希的产物，HTML 内引用自动改写）
 *  2. publicDir: false —— 项目没有传统 public 目录，静态资源全部由
 *     自定义插件 copyStaticAndPrecache 在构建收尾阶段手工复制：
 *     - aosp-desktop/apps/ 下 20 个 iframe 子应用 HTML：运行时以字符串路径
 *       'apps/xxx/index.html' 动态加载（相对 /aosp-desktop/ 解析），Rollup
 *       无法静态分析，必须原样复制到 dist/aosp-desktop/apps/
 *     - icons/ 与 manifest.webmanifest：根 index.html 用绝对路径引用，
 *       Vite 不处理，复制到 dist 根即可命中
 *     - sw.js：复制并替换 __BUILD_ID__ 占位符为本次构建 id
 *     - 扫描 dist 全部产物生成 precache-manifest.json，供 SW install 阶段全量预缓存
 *  4. 构建期 HTML 压缩（v7.16 精简）：iframe 子应用 HTML / launch.html /
 *     双入口 HTML 产物在复制与收尾阶段轻量压缩 —— 保守配置（空白只折叠不
 *     删除、保留 SVG 大小写与自闭合斜杠），源码目录保持可读，仅产物瘦身；
 *     压缩失败自动回退原样复制，绝不阻塞构建
 *  5. 除构建期压缩器 html-minifier-terser 外不引入任何第三方 vite 插件，
 *     复制/预缓存逻辑仍为 node:fs/promises + node:path 手写实现
 */
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fsp from 'node:fs/promises';
import { existsSync } from 'node:fs';   // v8.94 #138：dist 完整性断言用的同步存在性检查
import { checkRegistry } from './scripts/scan-globals.mjs';   // v10.48 #242：window.__ 全局登记闸的数据源与对账逻辑

/** 项目根目录（vite.config.js 所在目录） */
const rootDir = path.dirname(fileURLToPath(import.meta.url));
/** 构建输出目录 */
const distDir = path.join(rootDir, 'dist');
/** 预缓存清单文件名（生成时排除自身，避免把清单也缓存进去造成自引用） */
const PRECACHE_MANIFEST_NAME = 'precache-manifest.json';
/**
 * v9.69（#184）：预缓存排除清单 —— 大体积按需资源不进 SW 安装期全量预下载。
 * 路径 = 相对 dist 根的站点 URL（斜杠分隔，与 toSiteUrl 输出同构）。
 * 运行时语义：首次懒加载请求未命中缓存 → fetch handler cacheFirst 回源下载并回填，
 * 二次进入命中缓存（离线亦可用）。清单单一真源 = scripts/lib/precache-exclude.mjs
 * （#184 首例 mqtt；#280 v11.14 扩容 12 件 vendor 按需化，首装 -14.64 MiB dist 口径）。
 */
// #280 建议③（R155 窗 v11.14）：预缓存排除清单收敛为单一真源 scripts/lib/precache-exclude.mjs
// （#184 v9.69 首例 mqtt + 本卷 12 件 vendor 按需化；与 verify-dist 同源同值，双拷贝陷阱根治）
import { PRECACHE_EXCLUDE_ENTRIES } from './scripts/lib/precache-exclude.mjs';
const PRECACHE_EXCLUDE = new Set(PRECACHE_EXCLUDE_ENTRIES);

/** HTML 压缩配置（保守策略：功能零漂移优先，体积收益次之）
 *  - collapseWhitespace + conservativeCollapse：空白序列折叠为单个空格，
 *    绝不整段删除 —— 行内元素间距 / pre / textarea 语义完整保留
 *  - caseSensitive + keepClosingSlash：SVG 标签大小写（linearGradient 等）
 *    与自闭合斜杠原样保留，渲染零风险
 *  - 不做：属性排序 / 引号删除 / 布尔属性折叠 / 标签内空白删除（高风险项全关）
 */
const HTML_MINIFY_OPTS = {
  collapseWhitespace: true,
  conservativeCollapse: true,
  removeComments: true,
  minifyCSS: true,
  minifyJS: true,
  caseSensitive: true,
  keepClosingSlash: true,
  noNewlinesBeforeTagClosing: true,
  collapseBooleanAttributes: false,
  removeAttributeQuotes: false,
  removeTagWhitespace: false,
  sortAttributes: false,
  sortClassName: false,
  minifyURLs: false,
};

/** 同上，但内联脚本按 ES Module 解析（dice 等 type="module" 子应用的重试通道） */
const HTML_MINIFY_OPTS_MODULE = { ...HTML_MINIFY_OPTS, minifyJS: { module: true } };

/** 递归复制目录（手写实现：mkdir -p + readdir + copyFile） */
async function copyDir(srcDir, destDir) {
  await fsp.mkdir(destDir, { recursive: true });
  const entries = await fsp.readdir(srcDir, { withFileTypes: true });
  await Promise.all(
    entries.map(async (entry) => {
      const src = path.join(srcDir, entry.name);
      const dest = path.join(destDir, entry.name);
      // 目录递归复制，文件直接逐字节拷贝
      if (entry.isDirectory()) await copyDir(src, dest);
      else await fsp.copyFile(src, dest);
    })
  );
}

/** 递归扫描目录下全部文件，返回绝对路径数组 */
async function walkFiles(dir) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walkFiles(full) : Promise.resolve([full]);
    })
  );
  return nested.flat();
}

/** 把 dist 内文件路径转为相对站点根的 URL（正斜杠、不带前导 /
 *  —— 相对路径在 GitHub Pages 项目子路径（如 /repo/）下同样成立：
 *  SW 内 cache.add(相对路径) 以 sw.js 所在目录为基准解析） */
function toSiteUrl(fileAbs) {
  return path.relative(distDir, fileAbs).split(path.sep).join('/');
}

/** 自定义插件：构建收尾时复制静态资源并生成预缓存清单（手写，零第三方 vite 插件） */
function copyStaticAndPrecache() {
  return {
    name: 'copy-static-and-precache',
    // 仅在 vite build 时生效，dev server 不需要
    apply: 'build',
    async closeBundle() {
      // 本次构建 id（base36 时间戳），同时用于替换 sw.js 的 __BUILD_ID__ 占位符
      const buildId = Date.now().toString(36);
      const log = (msg) => console.log(`[copy-static-and-precache] ${msg}`);

      // 压缩器按需装载（构建期依赖，dev/config 加载零开销）
      const { minify } = await import('html-minifier-terser');
      let lastMinifyErr = null;

      // v9.05 #152：内联应用支持多文件形态后，兄弟 .js/.mjs/.css 也需要压缩。
      // 复用 vite 自带的 esbuild（非新增依赖，零体积代价）。
      const { transform: esbuildTransform } = await import('esbuild');

      /**
       * 压缩单个兄弟资源（js / mjs / css），失败回退原样复制，绝不阻塞构建。
       * @returns {Promise<{ok:boolean, before:number, after:number}>}
       */
      const minifyAssetTo = async (srcPath, destPath) => {
        const before = await fsp.readFile(srcPath, 'utf-8');
        const ext = path.extname(srcPath).toLowerCase();
        try {
          const r = await esbuildTransform(before, {
            loader: ext === '.css' ? 'css' : 'js',
            minify: true,
            // 子应用多为经典脚本或 ESM，target 取较低档保证语法零破坏
            target: 'es2020',
            // mjs 一律按 ES Module 解析；js 保持默认以兼容经典脚本
            format: ext === '.mjs' ? 'esm' : undefined,
            legalComments: 'none',
          });
          await fsp.writeFile(destPath, r.code, 'utf-8');
          return { ok: true, before: before.length, after: r.code.length };
        } catch (e) {
          lastMinifyErr = e;
          console.warn(
            `[copy-static-and-precache] ⚠ ${path.relative(rootDir, srcPath)} 压缩失败（${e.message}），已回退原样复制`
          );
          await fsp.copyFile(srcPath, destPath);
          return { ok: false, before: before.length, after: before.length };
        }
      };

      // 单文件 HTML 压缩落盘：先按经典脚本解析，失败（如 type="module"
      // 内联 import）再按 module 重试，仍失败则回退原样复制 —— 绝不阻塞构建
      const minifyHtmlTo = async (srcPath, destPath) => {
        const before = await fsp.readFile(srcPath, 'utf-8');
        for (const opts of [HTML_MINIFY_OPTS, HTML_MINIFY_OPTS_MODULE]) {
          try {
            const after = await minify(before, opts);
            await fsp.writeFile(destPath, after, 'utf-8');
            return { ok: true, before: before.length, after: after.length };
          } catch (e) { lastMinifyErr = e; /* 换下一档或最终回退 */ }
        }
        console.warn(`[copy-static-and-precache] ⚠ ${path.relative(rootDir, srcPath)} 压缩失败（${lastMinifyErr.message}），已回退原样复制`);
        if (srcPath !== destPath) await fsp.copyFile(srcPath, destPath);
        return { ok: false, before: before.length, after: before.length };
      };

      // 1) 复制 20+ 个 iframe 子应用（构建期压缩：
      //    注释剥离 + 空白折叠 + 内联 JS/CSS 压缩，源码目录不动）：
      //    运行时由 js 以字符串路径动态 iframe 加载，Vite/Rollup 无法静态分析，
      //    原样保持 dist/aosp-desktop/apps/<name>/index.html 结构即可命中相对路径
      //
      //    v9.05 #152：内联应用支持【多文件形态】—— 除 index.html 外，同目录的
      //    兄弟 .js/.mjs/.css（以及 assets/ 等普通静态文件）一并复制；
      //    js/mjs/css 走 esbuild 压缩，其余原样复制。此前 messages / midi-player /
      //    code-editor / ocr 等带兄弟文件的应用一律原样复制，白白浪费体积。
      const appsSrc = path.join(rootDir, 'aosp-desktop', 'apps');
      const appsDest = path.join(distDir, 'aosp-desktop', 'apps');
      await fsp.mkdir(appsDest, { recursive: true });
      const appFiles = await walkFiles(appsSrc);
      let htmlBytesIn = 0, htmlBytesOut = 0, htmlCount = 0;
      let assetBytesIn = 0, assetBytesOut = 0, assetCount = 0;
      let rawCount = 0, failed = 0;
      for (const src of appFiles) {
        const dest = path.join(appsDest, path.relative(appsSrc, src));
        await fsp.mkdir(path.dirname(dest), { recursive: true });
        const ext = path.extname(src).toLowerCase();
        if (ext === '.html') {
          const r = await minifyHtmlTo(src, dest);
          htmlBytesIn += r.before; htmlBytesOut += r.after;
          htmlCount++; if (!r.ok) failed++;
        } else if (ext === '.js' || ext === '.mjs' || ext === '.css') {
          const r = await minifyAssetTo(src, dest);
          assetBytesIn += r.before; assetBytesOut += r.after;
          assetCount++; if (!r.ok) failed++;
        } else {
          await fsp.copyFile(src, dest);
          rawCount++;
        }
      }
      const pct = htmlBytesIn ? Math.round((1 - htmlBytesOut / htmlBytesIn) * 100) : 0;
      let appMsg = `子应用处理完成：${appFiles.length} 个文件（HTML ${htmlCount} 个压缩 ${Math.round(htmlBytesIn / 1024)}KB → ${Math.round(htmlBytesOut / 1024)}KB，省 ${pct}%`;
      if (assetCount) {
        const apct = assetBytesIn ? Math.round((1 - assetBytesOut / assetBytesIn) * 100) : 0;
        appMsg += `；兄弟资源 ${assetCount} 个压缩 ${Math.round(assetBytesIn / 1024)}KB → ${Math.round(assetBytesOut / 1024)}KB，省 ${apct}%`;
      }
      appMsg += `${failed ? `，回退 ${failed} 个` : ''}；原样复制 ${rawCount} 个）`;
      log(appMsg);

      // 1.05) v9.05 #152：兄弟引用完整性断言 —— 内联应用改多文件后，
      //      index.html 里的 ./xxx.js / ../_shared/xxx.css 等相对引用若拼错，
      //      症状与 #138 完全一致（部署版静默 404、本地源码毫无感知）。
      //      这里在复制后扫描全部引用并断言存在，缺失直接 fail 构建。
      const SIBLING_REF_RE = /(?:src|href)\s*=\s*["'](\.{1,2}\/[^"'）)\s]+)["']/g;
      const missingRefs = [];
      for (const src of appFiles.filter((f) => f.endsWith('.html'))) {
        const txt = await fsp.readFile(src, 'utf-8');
        const dir = path.dirname(src);
        for (const m of txt.matchAll(SIBLING_REF_RE)) {
          const ref = m[1].split(/[?#]/)[0]; // 去 query/hash
          if (!ref) continue;
          if (!existsSync(path.resolve(dir, ref))) {
            missingRefs.push(`${path.relative(rootDir, src)} → ${ref}`);
          }
        }
      }
      if (missingRefs.length) {
        throw new Error(
          `[copy-static-and-precache] 内联应用兄弟引用缺失（#152）：\n` +
          missingRefs.map((s) => `  - ${s}`).join('\n')
        );
      }
      log(`内联应用兄弟引用校验通过（${appFiles.filter((f) => f.endsWith('.html')).length} 个 HTML）`);

      // 1.06) v10.38 #228/#227/#230 三合一：应用质量评分卡（取代 v9.46 #181 白名单制准入 lint）。
      //      #228 制度性根因修正：原准入 lint 是 17 应用硬编码白名单（清单制），24 个应用完全
      //      绕过检查（41 应用实测 13 个偏薄、3 个严重档全部出自从未被检查的 11 个）——
      //      现删除白名单，改 scripts/audit-app-quality.mjs 全量扫描：
      //        · fs.readdir 遍历 aosp-desktop/apps/ 全部目录（排除 _shared 与文件项），
      //          新应用落盘自动纳入，「已检查 N」恒等于实际目录数；
      //        · 8 项评分卡（A 令牌密度 / B 760px 真分栏 / C SDK 真调用 / D 滑块单源 +
      //          形态锚 / E 无障碍 / F 动效 / G 持久化 / H 测试覆盖）+ 分档输出；
      //        · 分期（#230 §四）：阶段 1 本批只 warn 不阻断；阶段 2 严重档 fail；
      //          阶段 3 全部 fail（APP_QUALITY_PHASE 环境变量或 opts.phase 切换）；
      //        · 两类失败任何阶段都硬 fail：D 滑块单源门禁（#227 要求④ —— 本批已完成
      //          全库 15 应用滑块接入 _shared/idle-slider.css 单源化，回归即断构建）+
      //          基线回退门禁（scripts/quality-baseline.json：曾经达标的项掉线即 fail，
      //          保证原 17 应用白名单的门禁强度在全量化后不变弱）；
      //        · 模板同审（app-template-multi 三件套 + app-template.html 单文件模板，
      //          #181 准入⑥语义：模板不达标 = 生成物天然不达标），不占应用计数。
      //      偏薄应用的内容整改（#228 要求④）按用户可见度分批推进，评分卡本批 warn 在
      //      构建输出中持续曝光缺口，防「摸底一次性过期」（#230 §一）。
      const { runQualityAudit } = await import('./scripts/audit-app-quality.mjs');
      const audit = await runQualityAudit(rootDir, { phase: 1, log });
      if (audit.checked < 1) {
        throw new Error('[copy-static-and-precache] 评分卡扫描到 0 个应用 —— apps 目录异常，拒绝带病构建');
      }
      if (audit.hardFailures.length) {
        throw new Error(
          `[copy-static-and-precache] 应用质量门禁不通过（#228/#227/#230 三合一）：\n` +
          audit.hardFailures.map((s) => `  - ${s}`).join('\n')
        );
      }

      // 1.5) v7.7-A：Material Symbols 本地图标字体（桌面 + 子应用共用）——
      //      与子应用同机制原样复制，保持相对路径 ../../assets/fonts/ 在两端一致命中
      const assetsSrc = path.join(rootDir, 'aosp-desktop', 'assets');
      if (await fsp.stat(assetsSrc).then(() => true).catch(() => false)) {
        await copyDir(assetsSrc, path.join(distDir, 'aosp-desktop', 'assets'));
        log('aosp-desktop/assets 本地字体复制完成');
      }

      // 1.6) v7.52：安装包沙箱 SDK（js/pkg-sdk.js）—— 非模块经典脚本，不被任何
      //      ESM import 引用 → Rollup 不会打包它，必须显式复制进 dist。
      //      sw.js 供包内容时按 <script src> 注入（相对 registration.scope 解析，
      //      源码版 / 任意子路径部署版均命中）。
      //      v7.61：音乐应用 iframe 的 ES module 依赖（zip-reader / pkg-manifest /
      //      media-meta）—— iframe 内 <script type="module"> 相对引用 '../../js/...'，
      //      dist 中必须存在源码路径同名文件；三者均纯逻辑（zip-reader 仅依赖
      //      pkg-manifest），原样复制即用，且被下方 dist 全量扫描纳入 SW 预缓存清单。
      //
      //      v8.94 (#138 修复)：白名单改为【自动扫描 + 合并】——原手工白名单自 v7.52/v7.61
      //      起未再维护，v8.40~v8.63 新增的 14 个 *-core.js 与 spring.js /
      //      aosp/media-wave.js 从未入列，导致 dist 缺 16 个文件、15 个应用在部署版
      //      静默失效（本地源码目录齐全 + e2e 只跑源码 → 永不暴露）。
      //      现扫描全部 apps/**/index.html 中的 '../../js/<path>' 引用（经典 <script src>
      //      与 ESM `from '...'` 两种写法一并覆盖），与下方显式清单合并去重后统一复制。
      const jsStaticFiles = [
        'pkg-sdk.js',
        'media-meta.js',
        'pkg/zip-reader.js',
        'pkg/pkg-manifest.js',
      ];

      // 扫描子应用 HTML 对 ../../js/ 的全部引用（含 import 形式），杜绝白名单腐化
      const JS_REF_RE = /["']\.\.\/\.\.\/js\/([A-Za-z0-9_./@-]+)["']/g;
      // #330 9.3 Gastown：A17 Expressive Switch 共享样式通道 —— iframe 以
      //   '../../css/<file>' 引用 md3-theme.css 时同 1.6 口径复制到 dist，
      //   与 1.65 import 闭包同属静态引用防线，杜绝「源码能跑 / Pages 404」。
      const CSS_REF_RE = /["']\.\.\/\.\.\/css\/([A-Za-z0-9_./@-]+\.css)["']/g;
      const scannedJs = new Set();
      const scannedCss = new Set();
      for (const html of appFiles.filter((f) => f.endsWith('.html'))) {
        const txt = await fsp.readFile(html, 'utf-8');
        for (const m of txt.matchAll(JS_REF_RE)) scannedJs.add(m[1]);
        for (const m of txt.matchAll(CSS_REF_RE)) scannedCss.add(m[1]);
      }
      // 1.6b) #281：根壳 index.html 经典 <script src="js/..."> 引用并入同一通道 ——
      //      1.6 只扫 apps/**/index.html 的 '../../js/' 形态；根壳自身的经典脚本
      //      （js/error-hub.js，#281 根壳错误捕获层，非 module 不入 Rollup 图谱）
      //      此前无任何通道覆盖 → dist 404（e2e:dist 43/44 FAIL 实证 #260 防线拦截）。
      //      先剥 type="module" 标签再扫（js/main.js 由 Rollup 打进 assets bundle，
      //      不得按散文件误拷——否则其相对 import 会触发 1.65 递归拉整棵 ESM 图谱）。
      //      与 apps 面同 jsAll 去重合并，同口径走复制 + 双重完整性断言。
      const shellHtmlScan = (await fsp.readFile(path.join(rootDir, 'aosp-desktop', 'index.html'), 'utf-8'))
        .replace(/<script[^>]*type=["']module["'][^>]*>/g, '');
      const SHELL_JS_RE = /<script[^>]*\ssrc=["']js\/([A-Za-z0-9_./@-]+\.js)["']/g;
      for (const m of shellHtmlScan.matchAll(SHELL_JS_RE)) scannedJs.add(m[1]);
      const jsAll = [...new Set([...jsStaticFiles, ...scannedJs])].sort();

      let jsCopied = 0;
      const jsMissing = [];
      for (const jsRel of jsAll) {
        const src = path.join(rootDir, 'aosp-desktop', 'js', jsRel);
        if (await fsp.stat(src).then(() => true).catch(() => false)) {
          const dest = path.join(distDir, 'aosp-desktop', 'js', jsRel);
          await fsp.mkdir(path.dirname(dest), { recursive: true });
          await fsp.copyFile(src, dest);
          jsCopied++;
        } else {
          jsMissing.push(jsRel);
        }
      }
      log(`aosp-desktop/js 静态通道复制完成：${jsCopied} 个（白名单 ${jsStaticFiles.length} + 扫描 ${scannedJs.size} → 去重 ${jsAll.length}）`);

      // dist 完整性断言：任何被引用却在源码 tree 中不存在的文件 → 直接 fail 构建
      // （#138 的复发防线：宁可构建失败，也不再静默产出缺文件的部署包）
      if (jsMissing.length) {
        throw new Error(
          `[copy-static-and-precache] dist 完整性校验失败：以下被 apps/*/index.html 引用的 js 在源码中不存在：\n` +
          jsMissing.map((p) => `  - aosp-desktop/js/${p}`).join('\n')
        );
      }

      // 复检：确认每个引用目标在 dist 中确已就位（防复制阶段静默跳过）
      const jsAbsent = jsAll.filter(
        (jsRel) => !existsSync(path.join(distDir, 'aosp-desktop', 'js', jsRel))
      );
      if (jsAbsent.length) {
        throw new Error(
          `[copy-static-and-precache] dist 完整性校验失败：以下文件复制后仍未就位：\n` +
          jsAbsent.map((p) => `  - aosp-desktop/js/${p}`).join('\n')
        );
      }
      log(`dist 完整性校验通过：${jsAll.length} 个 js 引用全部就位`);
      // 共享 CSS 引用复制与完整性断言（与 js 通道同口径）
      for (const cssRel of [...scannedCss].sort()) {
        const src = path.join(rootDir, 'aosp-desktop', 'css', cssRel);
        const dest = path.join(distDir, 'aosp-desktop', 'css', cssRel);
        if (await fsp.stat(src).then(() => true).catch(() => false)) {
          await fsp.mkdir(path.dirname(dest), { recursive: true });
          await fsp.copyFile(src, dest);
        } else {
          throw new Error(`[copy-static-and-precache] dist 完整性校验失败：引用的 css 不存在：aosp-desktop/css/${cssRel}`);
        }
      }
      if (scannedCss.size) log(`aosp-desktop/css 共享样式通道复制完成：${scannedCss.size} 个`);

      // 1.65) v10.67 #260：模块图 import 闭包补复制 —— mjs/js 内部相对 import 的盲区根治。
      //      1.6 扫描只覆盖 apps/**/index.html 内的 '../../js/' 引用；v9.75（#158）给
      //      clock-app/alarm.mjs、timer.mjs 加的 `import ... from '../../js/aosp/alarm-ringtone.js'`
      //      是 mjs 文件之间的 import，从不在扫描范围 → alarm-ringtone.js 从未进 dist →
      //      线上时钟模块图整链静默崩两周（#260 根因链：module script 404 只报 console
      //      error、零 pageerror，三道防线全漏）。
      //      现扫描 dist 内全部 .js/.mjs 的相对 import（apps/** 与 js/** 两个面统一收口），
      //      dist 缺失的候选从源码映射补复制（.js/.mjs 与 1.6 通道同口径走 esbuild 压缩），
      //      复制后重扫直至不动点（链式 import 一并自动补齐）；源码也没有 → fail 构建，
      //      宁可构建失败也不再静默产出模块图断链的部署包（#138 纪律同律）。
      //      纯逻辑真源 = scripts/lib/module-import-graph.js（verify-dist ②b 段同源对账）。
      {
        const { extractRelImports, resolveImportCandidates } = await import('./scripts/lib/module-import-graph.js');
        const collectDistJsRel = async () => {
          const out = [];
          const base = path.join(distDir, 'aosp-desktop');
          const walk = async (dir) => {
            for (const name of await fsp.readdir(dir, { withFileTypes: true })) {
              const abs = path.join(dir, name.name);
              if (name.isDirectory()) await walk(abs);
              else if (/\.(js|mjs)$/i.test(name.name)) out.push(path.relative(distDir, abs).split(path.sep).join('/'));
            }
          };
          if (existsSync(base)) await walk(base);
          return out;
        };
        let closureCopied = 0;
        const closureMissing = [];
        for (let guard = 0; ; guard++) {
          if (guard > 32) throw new Error('[copy-static-and-precache] 1.65 import 闭包不动点超限（>32 轮）——疑似复制回环，拒绝带病构建');
          const distJsRels = await collectDistJsRel();
          let dirty = 0;
          for (const rel of distJsRels) {
            const code = await fsp.readFile(path.join(distDir, rel), 'utf-8');
            const baseDir = rel.slice(0, rel.lastIndexOf('/'));
            for (const spec of extractRelImports(code)) {
              const cands = resolveImportCandidates(baseDir, spec);
              if (!cands.length) continue;
              // 该说明符任一候选已在 dist → 就位，跳过（防无扩展名说明符重复复制多候选）
              if (cands.some((c) => existsSync(path.join(distDir, c)))) continue;
              // 映射回源码：dist/<X> ↔ 源码根/<X>（取第一个源码存在的候选补复制）
              const srcHit = cands.find((c) => existsSync(path.join(rootDir, c)));
              if (!srcHit) { closureMissing.push({ from: rel, spec, resolved: cands }); continue; }
              const destAbs = path.join(distDir, srcHit);
              await fsp.mkdir(path.dirname(destAbs), { recursive: true });
              if (/\.(js|mjs)$/i.test(srcHit)) await minifyAssetTo(path.join(rootDir, srcHit), destAbs);
              else await fsp.copyFile(path.join(rootDir, srcHit), destAbs);
              dirty++; closureCopied++;
            }
          }
          if (!dirty) break; // 不动点：本轮零补复制
        }
        if (closureMissing.length) {
          throw new Error(
            `[copy-static-and-precache] 1.65 模块图 import 闭包校验失败（#260）：以下 import 目标在 dist 与源码中均不存在：\n` +
            closureMissing.slice(0, 20).map((m) => `  - ${m.from} → ${m.spec}（候选 ${m.resolved[0]}）`).join('\n')
          );
        }
        if (closureCopied) log(`1.65 import 闭包补复制完成：${closureCopied} 个（mjs/js 内部相对 import 盲区根治 #260）`);
        else log('1.65 import 闭包校验通过：dist 内全部 .js/.mjs 相对 import 目标已就位（零补复制）');
      }

      // 2) PWA 图标与清单：落到 dist 根（根 index.html 的绝对引用已改相对路径）
      await copyDir(path.join(rootDir, 'icons'), path.join(distDir, 'icons'));
      await fsp.copyFile(
        path.join(rootDir, 'manifest.webmanifest'),
        path.join(distDir, 'manifest.webmanifest')
      );
      // #298 治本：市场目录数据源 catalog.json 纳入 dist（同源 fetch 链首选位；
      // precache 为 dist 全产物扫描自动纳入 → 生产/离线市场目录均可用）
      await fsp.copyFile(
        path.join(rootDir, 'aosp-desktop', 'catalog.json'),
        path.join(distDir, 'aosp-desktop', 'catalog.json')
      );
      // Uiverse 缝合新增：launch.html（MD3 启动分享页）单文件零构建，压缩后落 dist
      const launchR = await minifyHtmlTo(
        path.join(rootDir, 'launch.html'),
        path.join(distDir, 'launch.html')
      );
      if (launchR.ok) {
        log(`launch.html 压缩完成：${Math.round(launchR.before / 1024)}KB → ${Math.round(launchR.after / 1024)}KB`);
      }
      // .nojekyll：禁止 GitHub Pages 跑 Jekyll 处理（避免下划线/特殊文件被忽略）
      await fsp.writeFile(path.join(distDir, '.nojekyll'), '', 'utf-8');
      log('icons/ manifest.webmanifest catalog.json(#298) .nojekyll 复制完成');

      // 2.5) 修正 Vite 哈希化的 manifest 副本（dist/assets/manifest-*.webmanifest）：
      //      其内部 start_url/scope/icons 若为根绝对路径，在 GitHub Pages 子路径
      //      部署下会指错位置；改为相对该 manifest 自身位置（assets/ 下 → 上一级）
      const assetsDir = path.join(distDir, 'assets');
      try {
        const hashed = (await fsp.readdir(assetsDir)).filter((f) => f.startsWith('manifest-') && f.endsWith('.webmanifest'));
        for (const name of hashed) {
          const p = path.join(assetsDir, name);
          let txt = await fsp.readFile(p, 'utf-8');
          txt = txt.replace(/"start_url"\s*:\s*"\.\/"/g, '"start_url": "../"')
                   .replace(/"scope"\s*:\s*"\.\/"/g, '"scope": "../"')
                   .replace(/"\.\/icons\//g, '"../icons/');
          await fsp.writeFile(p, txt, 'utf-8');
          log(`assets/${name} 子路径路径修正完成`);
        }
      } catch (e) { log('无哈希 manifest 副本或修正跳过：' + e.message); }

      // 3) Service Worker：原样复制并替换 __SW_VERSION__ 与 __BUILD_ID__。
      //    每次构建 sw.js 字节内容都会变化 → 浏览器 byte-diff 检测到 SW 更新，
      //    触发重新 install（全量预缓存新哈希产物）→ activate 清理旧缓存
      const swSrc = path.join(rootDir, 'sw.js');
      let swCode = await fsp.readFile(swSrc, 'utf-8');
      // #223 版本单一真源：从 package.json version 归一为 vX.YZ 展示形注入
      // （与 sync-readme-version.mjs 的 normalize/display 同律；padStart 补零不截断，
      // 10.100.0 → v10.100 三位数安全）。替代 v7.91 起冻结的 'geek-v100' 化石，
      // 设置页「系统版本」经既有提取链自动跟随真源，零新增运行时机制。
      const pkgRaw = JSON.parse(await fsp.readFile(path.join(rootDir, 'package.json'), 'utf-8'));
      const pvMatch = String(pkgRaw.version).match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
      if (!pvMatch) throw new Error(`[copy-static-and-precache] package.json version 无法解析：${pkgRaw.version}`);
      const swVersion = `v${pvMatch[1]}.${String(Number(pvMatch[2])).padStart(2, '0')}`;
      swCode = swCode.replaceAll('__SW_VERSION__', swVersion);
      swCode = swCode.replaceAll('__BUILD_ID__', buildId);
      await fsp.writeFile(path.join(distDir, 'sw.js'), swCode, 'utf-8');
      log(`sw.js 复制完成，__SW_VERSION__ → ${swVersion}，__BUILD_ID__ → ${buildId}`);

      // 3.5) 双入口 HTML 产物收尾压缩：Vite 只处理模块依赖链，不压缩
      //      入口文档内的空白缩进与内联经典脚本 —— 在此统一补上
      //      （路径与产物名不变，precache 清单与 SW 引用不受影响）
      for (const entry of ['index.html', 'aosp-desktop/index.html']) {
        const abs = path.join(distDir, entry);
        if (await fsp.stat(abs).then(() => true).catch(() => false)) {
          const r = await minifyHtmlTo(abs, abs);
          if (r.ok) log(`${entry} 入口压缩完成：${Math.round(r.before / 1024)}KB → ${Math.round(r.after / 1024)}KB`);
        }
      }

      // 4) 生成预缓存清单：递归扫描 dist 全部文件（排除清单自身），
      //    供 sw.js install 阶段读取并全量 cache.add
      const manifestAbs = path.join(distDir, PRECACHE_MANIFEST_NAME);
      const allFiles = await walkFiles(distDir);
      const urls = allFiles
        .filter((f) => f !== manifestAbs)
        .map((f) => toSiteUrl(f))
        .filter((u) => !PRECACHE_EXCLUDE.has(u))
        .sort();
      await fsp.writeFile(
        manifestAbs,
        JSON.stringify({ files: urls }, null, 2),
        'utf-8'
      );
      log(`precache-manifest.json 生成完成：${urls.length} 个 URL`);
    },
  };
}

/**
 * v10.48（#242）：window.__ 全局命名空间登记闸 —— 源树扫出未登记全局即 fail 构建。
 * 防的是「#226 型土壤再生长」：新名字必须先入 docs/globals-registry.json（单一真源，
 * 由 scripts/scan-globals.mjs 生成并人工核分类）才准出场；登记表与源树漂移同样拦下。
 * 与 tests/v242 一致性锚双闸兜底（CI vitest 也会跑同一对账）。
 */
function globalsRegistryGuard() {
  return {
    name: 'globals-registry-guard',
    buildStart() {
      const r = checkRegistry();
      if (r.error) throw new Error('[globals-registry-guard] ' + r.error);
      if (!r.ok) {
        const parts = [];
        if (r.added.length) {
          parts.push('未登记新全局: ' + r.added.join(', ') + '（先 node scripts/scan-globals.mjs 补登记并核分类）');
        }
        if (r.removed.length) {
          parts.push('登记表冗余（源树已无）: ' + r.removed.join(', '));
        }
        throw new Error('[globals-registry-guard] ' + parts.join(' | '));
      }
    },
  };
}

export default defineConfig({
  // 相对基准：构建产物用相对路径引用资源，部署在域名根路径与 GitHub Pages
  // 项目子路径（https://<user>.github.io/<repo>/）下均可直接运行
  base: './',
  // 无传统 public 目录，静态资源统一由上方插件在构建后手工复制
  publicDir: false,
  build: {
    // 目标语法基线：2020 年起的浏览器（可选链、空值合并等），不引入过重的降级代码
    target: 'es2020',
    rollupOptions: {
      input: {
        // 根壳：iframe 外层文档（内联经典 script，Vite 原样保留）
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        // 桌面主文档：10 CSS + main.js 模块依赖链在此打包
        desktop: fileURLToPath(new URL('./aosp-desktop/index.html', import.meta.url)),
      },
    },
  },
  plugins: [globalsRegistryGuard(), copyStaticAndPrecache()],
});
