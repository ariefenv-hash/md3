#!/usr/bin/env node
// ==================== gen-adaptive-icons.mjs — Adaptive/Themed Icon 矢量层生成器 ====================
//
// 单一真源：选定图案「06 点阵 · grid」的 path 几何。四件 SVG 由本文件同源产出，
// 不产生第二套图标库；Web/PWA 侧走 background+foreground 合成，APK 侧由系统
// tint monochrome 层，两侧共用同一组圆点坐标。
//
// 口径（沿用既有 app-icons.js 与 #292 PWA 对齐纪律）：
//   · 108dp adaptive viewport / 中心 72dp 安全区（8 圆外缘 26..82，中心 54，
//     最大半径 28 ≤ 36 安全区半径）
//   · 纯色 squircle rx=26、零渐变、零阴影
//   · background 取 hsl(var(--md-h, 215) 78% 42%)：宿主/iframe 注入 --md-h 时跟随
//     动态取色，独立图片文档回退 215（manifest 固化静态默认值的同律，非第二套色板）
//   · foreground 白色几何主体、透明底；monochrome 单色 #000 透明底供系统 tint
//
// 用法：node scripts/gen-adaptive-icons.mjs            # 生成四件（build 前调用）
//       node scripts/gen-adaptive-icons.mjs --check    # 与盘上逐字节比对（不一致 exit 1）

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADAPTIVE = join(ROOT, 'icons', 'adaptive');
const CHECK = process.argv.includes('--check');

// ---- 单一真源：06 点阵 · grid ----
const VIEW = 108;
const RX = 26;
const DOTS = [
  [34, 34, 6], [54, 34, 8], [74, 34, 6],
  [34, 54, 8],               [74, 54, 8],
  [34, 74, 6], [54, 74, 8], [74, 74, 6],
];
const BG = 'hsl(var(--md-h, 215) 78% 42%)';

const dots = (fill) => `<g fill="${fill}">\n` +
  DOTS.map(([cx, cy, r]) => `    <circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('\n') + '\n  </g>';

const HEAD = (w, h, note) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${VIEW} ${VIEW}">\n` +
  `  <!-- ${note} -->\n`;
const FOOT = '</svg>\n';

// ① background：纯色 squircle，--md-h 派生
const background = HEAD(VIEW, VIEW,
  'background 层 · 06 点阵 · 纯色 squircle 108dp / rx26 / 零渐变零阴影 / hsl(--md-h 78% 42%) 派生') +
  `  <rect width="${VIEW}" height="${VIEW}" rx="${RX}" style="fill:${BG}"/>\n` + FOOT;

// ② foreground：白色点阵，透明底，中心方孔由底板上透（不画 = 自然挖空）
const foreground = HEAD(VIEW, VIEW,
  'foreground 层 · 06 点阵 · 8 圆白色主体 / 透明底 / 落在中心 72dp 安全区内') +
  '  ' + dots('#FFFFFF') + '\n' + FOOT;

// ③ monochrome：同组圆点单色 #000，供 Android Themed Icons 系统取色 tint
const monoLayer = HEAD(VIEW, VIEW,
  'monochrome 层 · 06 点阵 · 与 foreground 同源 8 圆 / 单色 #000 透明底 / 系统按壁纸取色染此层') +
  '  ' + dots('#000000') + '\n' + FOOT;

// ④ manifest monochrome 声明位：同几何放大声明为 512（viewBox 不变，矢量无损）
const monoManifest = HEAD(512, 512,
  'manifest purpose=monochrome · 06 点阵 · 与 adaptive/monochrome 同源 / 512x512 声明位 / 零渐变零阴影') +
  '  ' + dots('#000000') + '\n' + FOOT;

const OUT = [
  [join(ADAPTIVE, 'ic-launcher-background.svg'), background],
  [join(ADAPTIVE, 'ic-launcher-foreground.svg'), foreground],
  [join(ADAPTIVE, 'ic-launcher-monochrome.svg'), monoLayer],
  [join(ROOT, 'icons', 'icon-monochrome-512.svg'), monoManifest],
];

mkdirSync(ADAPTIVE, { recursive: true });
let bad = 0;
for (const [p, text] of OUT) {
  const rel = p.slice(ROOT.length + 1);
  if (CHECK) {
    const onDisk = existsSync(p) ? readFileSync(p, 'utf8') : null;
    if (onDisk !== text) { console.error(`[adaptive-icons] 不一致：${rel}（先 node scripts/gen-adaptive-icons.mjs 再生）`); bad++; }
  } else {
    writeFileSync(p, text);
    console.log(`[adaptive-icons] 生成 ${rel}`);
  }
}
if (CHECK) {
  if (bad) process.exit(1);
  console.log(`[adaptive-icons] ${OUT.length} 件逐字节一致`);
}
