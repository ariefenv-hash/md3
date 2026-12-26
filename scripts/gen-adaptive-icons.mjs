#!/usr/bin/env node
// ==================== gen-adaptive-icons.mjs — Adaptive/Themed Icon 矢量层生成器 ====================
//
// 单一真源：① 选定图案「06 点阵 · grid」的 DOTS 几何（launcher 三件 + PWA monochrome）；
//           ② aosp-desktop/js/app-icons.js 的 APP_ICONS 本体模板（全量三层切分，含连字符引号 key）。
// 不产生第二套图标库：应用图标的 background/foreground/monochrome 全部由既有 SVG 模板
// 同源切出，坐标、色值表达式、注释一字不改；Web/PWA 侧仍走 background+foreground 合成，
// APK 侧由系统 tint monochrome 层，两侧共用同一组几何。
//
// 口径（沿用既有 app-icons.js 与 #292 PWA 对齐纪律）：
//   · 108dp adaptive viewport / rx=26 全出血底板 / 前景 translate(4,4) 把 100dp 内容居中
//   · background 保留原底板色表达式（其中 hsl(calc(var(--md-h,215) …)) 族随宿主 --md-h
//     动态取色，独立图片文档回退 215，与 #292「manifest 固化静态默认、Monet 运行时覆盖」同律）
//   · foreground 原样保留彩色装饰与白色主体、透明底
//   · monochrome 由 foreground 归一：所有着色统一 #000000，fill="none" 的描边语义保留，
//     供 Android Themed Icons 按壁纸取色 tint；零手工重画、零第二份几何
//   · 72dp 安全区：原 100dp 设计并非 adaptive 专用，前景由系统遮罩裁切，不虚报逐元素合规
//
// 用法：node scripts/gen-adaptive-icons.mjs            # 生成全量（build 前调用）
//       node scripts/gen-adaptive-icons.mjs --check    # 与盘上逐字节比对（不一致 exit 1）

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADAPTIVE = join(ROOT, 'icons', 'adaptive');
const APPS_DIR = join(ADAPTIVE, 'apps');
const APP_ICONS_SRC = join(ROOT, 'aosp-desktop', 'js', 'app-icons.js');
const CHECK = process.argv.includes('--check');

const VIEW = 108;
const RX = 26;
const OFFSET = 4; // (108 - 100) / 2：100dp 内容居中到 108dp viewport

const HEAD = (w, h, note) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${VIEW} ${VIEW}">\n` +
  `  <!-- ${note} -->\n`;
const FOOT = '</svg>\n';
const svgDoc = (w, h, note, inner) => HEAD(w, h, note) + inner + FOOT;

const OUT = new Map();
const put = (abs, text) => OUT.set(abs, text);

// ==================== ① launcher 样板：06 点阵 · grid ====================
const DOTS = [
  [34, 34, 6], [54, 34, 8], [74, 34, 6],
  [34, 54, 8],               [74, 54, 8],
  [34, 74, 6], [54, 74, 8], [74, 74, 6],
];
const BG = 'hsl(var(--md-h, 215) 78% 42%)';
const dots = (fill) => `<g fill="${fill}">\n` +
  DOTS.map(([cx, cy, r]) => `    <circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('\n') + '\n  </g>';

put(join(ADAPTIVE, 'ic-launcher-background.svg'),
  svgDoc(VIEW, VIEW,
    'background 层 · 06 点阵 · 纯色 squircle 108dp / rx26 / 零渐变零阴影 / hsl(--md-h 78% 42%) 派生',
    `  <rect width="${VIEW}" height="${VIEW}" rx="${RX}" style="fill:${BG}"/>\n`));

put(join(ADAPTIVE, 'ic-launcher-foreground.svg'),
  svgDoc(VIEW, VIEW,
    'foreground 层 · 06 点阵 · 8 圆白色主体 / 透明底 / 落在中心 72dp 安全区内',
    '  ' + dots('#FFFFFF') + '\n'));

put(join(ADAPTIVE, 'ic-launcher-monochrome.svg'),
  svgDoc(VIEW, VIEW,
    'monochrome 层 · 06 点阵 · 与 foreground 同源 8 圆 / 单色 #000 透明底 / 系统按壁纸取色染此层',
    '  ' + dots('#000000') + '\n'));

put(join(ROOT, 'icons', 'icon-monochrome-512.svg'),
  svgDoc(512, 512,
    'manifest purpose=monochrome · 06 点阵 · 与 adaptive/monochrome 同源 / 512x512 声明位 / 零渐变零阴影',
    '  ' + dots('#000000') + '\n'));

// ==================== ② APP_ICONS 本体全量切层 ====================
const appSrc = readFileSync(APP_ICONS_SRC, 'utf8');
// 与 APP_ICONS 本体同源：同时接受裸 key 与带连字符的引号 key（'code-editor' 等 5 个）；
// 别名赋值（APP_ICONS['x'] = ...）不是模板块，不参与切层。
const blocks = [...appSrc.matchAll(/^  (?:'([\w-]+)'|(\w+)): `([\s\S]*?)`,/gm)]
  .map((m) => ({ key: m[1] || m[2], body: m[3] }));
if (blocks.length < 30) throw new Error(`[adaptive-icons] app-icons.js 模板数异常：${blocks.length}`);
const blockKeys = new Set(blocks.map((b) => b.key));
if (blockKeys.size !== blocks.length) throw new Error('[adaptive-icons] 模板 key 重复');

/** 着色归一：所有 fill/stroke 着色 → #000000；fill="none" 与几何/透明度属性原样保留 */
const toMonochrome = (s) => s
  .replace(/style="fill:hsl\([^"]*\)"/g, 'fill="#000000"')
  .replace(/style="stroke:hsl\([^"]*\)"/g, 'stroke="#000000"')
  .replace(/fill="#[0-9a-fA-F]{3,8}"/g, 'fill="#000000"')
  .replace(/stroke="#[0-9a-fA-F]{3,8}"/g, 'stroke="#000000"');

// ---- 标识位判定：大元素保留作主剪影，小元素挖成透明洞（tint 后反白标识） ----
// 面积仅用于分主次，不参与几何输出：circle 取 r²、rect 取 w×h、polygon/path 取坐标包围盒。
// path / polygon 恒保留（主形状通常为此两类，避免 dice 六边形、四瓣轮廓被误挖）。
const ELEMENT_RE = /<(?:path|circle|rect|g|ellipse|line|polygon|polyline)\b[^>]*>/g;
const isFill = (t) => /\bfill="(?!none)/.test(t) || /style="fill:hsl/.test(t);
const isWhite = (t) => /fill="#FFFFFF"/i.test(t); // 白色是主体/高光，一律不作为标识位挖空
const knockable = (t) => /^<(?:circle|rect|ellipse|line)\b/.test(t);
const elementArea = (t) => {
  const r = t.match(/\br="([\d.]+)"/);
  if (r) return Number(r[1]) ** 2;
  const wh = t.match(/\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/);
  if (wh) return Number(wh[1]) * Number(wh[2]);
  const nums = (m) => m ? [...m[1].matchAll(/-?\d+(?:\.\d+)?/g)].map((x) => Number(x[0])) : null;
  const pts = nums(t.match(/\bpoints="([^"]+)"/));
  const d = nums(t.match(/\bd="([^"]+)"/));
  const a = pts || d;
  if (a && a.length >= 4) {
    const xs = a.filter((_, i) => i % 2 === 0), ys = a.filter((_, i) => i % 2 === 1);
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  }
  return 0;
};
const KNOCKOUT_RATIO = 0.35; // 面积 < 最大填充元素 × 0.35、非白、circle/rect 类 → 标识位

/** 由 foreground 原文构造单色 + alpha 的 monochrome 层内部。
 * #7.19 偏位错位根治，两条结构性纪律：
 *  ① 保结构：直接在 foreground 的缩进文本上按行摘除标识位，<g>…</g> 开闭合原样保留
 *     （早期按开标签序列重建会丢 </g>，phone / game2048 等含 rotate 嵌套 g 的图标
 *      成为非法 SVG，浏览器容错解析出偏位、残缺、空白）；
 *  ② 坐标系同构：mask 挂在无 transform 的根 <g> 上，mask 内挖空组与主剪影组
 *     各带同一个 translate(OFFSET,OFFSET)，两组都落在根 viewport 空间。 */
const buildMonochrome = (key, lines, tagLines) => {
  const elements = tagLines.map((x) => x.tag);
  const fills = elements.map((t, i) => (isFill(t) ? i : -1)).filter((i) => i >= 0);
  const sizes = new Map(fills.map((i) => [i, elementArea(elements[i])]));
  const max = fills.length ? Math.max(...sizes.values()) : 0;
  let knock = fills.filter((i) => !isWhite(elements[i]) && knockable(elements[i]) && sizes.get(i) < max * KNOCKOUT_RATIO);
  // §7.33 主轮廓洞：真源以 `adaptive: outline-knockout` 声明「这套的 path 是完整主形状」。
  // 白色圆底与 path 若同为实心，系统按 alpha tint 后会叠成纯色圆、形状全失；把该 path
  // 挖成连续透明洞，tint 后即露出完整轮廓剪影。声明在真源而非按 key 硬编码，避免误伤
  // calendar / map 等同样「白圆 + path」但需保留实心语义的套。
  if (lines.some((l) => l.includes('adaptive: outline-knockout'))) {
    knock = [...new Set([...knock, ...fills.filter((i) => !isWhite(elements[i]) && /^<path\b/.test(elements[i]))])].sort((a, b) => a - b);
  }
  const knockLines = new Set(knock.map((i) => tagLines[i].li));
  const mainText = lines.filter((_, li) => !knockLines.has(li)).map(toMonochrome).join('\n');
  const masked = knock.map((i) => toMonochrome(tagLines[i].tag));
  const g = 'translate(' + OFFSET + ',' + OFFSET + ')';
  const defs = masked.length
    ? `  <defs><mask id="knockout-${key}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VIEW}" height="${VIEW}">\n`
      + `    <rect width="${VIEW}" height="${VIEW}" fill="#ffffff"/>\n`
      + `    <g transform="${g}">\n`
      + masked.map((t) => '      ' + t).join('\n') + '\n    </g>\n  </mask></defs>\n'
    : '';
  const body = `  <g${masked.length ? ` mask="url(#knockout-${key})"` : ''}>\n`
    + `    <g transform="${g}">\n`
    + mainText.split('\n').map((l) => '  ' + l).join('\n') + '\n    </g>\n  </g>\n';
  return { inner: defs + body, knock };
};

const indexRows = [];
for (const { key, body } of blocks) {
  const innerM = body.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  if (!innerM) throw new Error(`[adaptive-icons] ${key}: 无 <svg> 主体`);
  const inner = innerM[1];
  const baseM = inner.match(/<rect width="100" height="100" rx="24"([^>]*)\/>/);
  if (!baseM) throw new Error(`[adaptive-icons] ${key}: 无 100dp 底板 rect`);
  const baseAttrs = baseM[1].trim();
  const restRaw = inner.slice(0, baseM.index) + inner.slice(baseM.index + baseM[0].length);
  if (inner.slice(0, baseM.index).trim()) throw new Error(`[adaptive-icons] ${key}: 底板非首个元素`);
  // foreground：仅规整空白与缩进；注释文本、坐标、色值表达式逐字保留
  const indent = (s) => s.trim().split('\n').map((l) => '    ' + l.trimStart()).join('\n');
  const fgInner = `  <g transform="translate(${OFFSET},${OFFSET})">\n${indent(restRaw)}\n  </g>\n`;
  // monochrome：程序化归一 + 按行摘除标识位；闭合并注释文本一并保留，结构合法
  const lines = indent(restRaw).split('\n');
  const tagLines = [];
  lines.forEach((l, li) => {
    const m = l.trim().match(ELEMENT_RE);
    if (m && l.trim().startsWith('<') && !l.trim().startsWith('</')) tagLines.push({ li, tag: m[0] });
  });
  const mono = buildMonochrome(key, lines, tagLines);
  const dynamic = baseAttrs.includes('var(--md-h');
  const dir = join(APPS_DIR, key);
  const rel = (name) => `icons/adaptive/apps/${key}/${name}.svg`;

  put(join(dir, 'background.svg'),
    svgDoc(VIEW, VIEW,
      `background 层 · ${key} · 108dp 全出血 squircle rx26 / 色值表达式沿用 app-icons.js / 零渐变零阴影`,
      `  <rect width="${VIEW}" height="${VIEW}" rx="${RX}" ${baseAttrs}/>\n`));
  put(join(dir, 'foreground.svg'),
    svgDoc(VIEW, VIEW,
      `foreground 层 · ${key} · 100dp 原设计平移 ${OFFSET} 居中 / 透明底 / 坐标与色值一字未改`, fgInner));
  put(join(dir, 'monochrome.svg'),
    svgDoc(VIEW, VIEW,
      `monochrome 层 · ${key} · 着色归一 #000000 / 小元素挖空为反白标识位 ${mono.knock.length} 处 / 系统按 alpha tint`,
      mono.inner));

  indexRows.push({
    key,
    background: rel('background'),
    foreground: rel('foreground'),
    monochrome: rel('monochrome'),
    dynamic,
    knockout: mono.knock,
  });
}

// 索引生成件：插件/APK 打包侧读取的唯一清单（无时间戳，逐字节可重现）
const index = {
  generator: 'scripts/gen-adaptive-icons.mjs',
  source: 'aosp-desktop/js/app-icons.js（APP_ICONS 本体模板，含连字符引号 key）',
  viewport: VIEW,
  base_rx: RX,
  foreground_offset: OFFSET,
  safe_zone: 72,
  layers: ['background', 'foreground', 'monochrome'],
  note: 'foreground 沿用 app-icons 100dp 设计平移 4 居中；72dp 安全区由系统遮罩裁切保证，不虚报逐元素合规。background 的 hsl(calc(var(--md-h,215) …)) 族随宿主动态取色，独立文档回退 215。monochrome 为单色 + alpha：面积 < 最大填充元素 0.35、非白色、circle/rect 类元素挖成透明洞作反白标识位（tint 后露底板）；白色是主体/高光一律保留，path/polygon 恒保留；knockout 登记的是 foreground 元素序列 0-based 索引。mask 挂在无 transform 的根 g 上，挖空组与主剪影组显式同构平移，杜绝跨渲染管线的 4dp 偏位错位。真源可声明 adaptive: outline-knockout，把主形状 path 挖成连续透明洞供系统 tint，避免与白色主体叠成实心团。',
  knockout_ratio: KNOCKOUT_RATIO,
  count: indexRows.length,
  dynamic_count: indexRows.filter((r) => r.dynamic).length,
  knockout_count: indexRows.reduce((n, r) => n + r.knockout.length, 0),
  apps: indexRows,
};
put(join(APPS_DIR, 'index.json'), JSON.stringify(index, null, 2) + '\n');

// ==================== 写入 / 对账 ====================
for (const p of new Set([...OUT.keys()].map(dirname))) mkdirSync(p, { recursive: true });
let bad = 0;
for (const [p, text] of OUT) {
  const rel = p.slice(ROOT.length + 1);
  if (CHECK) {
    const onDisk = existsSync(p) ? readFileSync(p, 'utf8') : null;
    if (onDisk !== text) { console.error(`[adaptive-icons] 不一致：${rel}（先 node scripts/gen-adaptive-icons.mjs 再生）`); bad++; }
  } else {
    writeFileSync(p, text);
  }
}
if (CHECK) {
  if (bad) process.exit(1);
  console.log(`[adaptive-icons] ${OUT.size} 件逐字节一致（launcher 样板 4 + 应用 ${blocks.length}×3 + 索引 1）`);
} else {
  console.log(`[adaptive-icons] 生成 ${OUT.size} 件：launcher 样板 4 + 应用 ${blocks.length}×3 + 索引 1；dynamic ${index.dynamic_count}`);
}
