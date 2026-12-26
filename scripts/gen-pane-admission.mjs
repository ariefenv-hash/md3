#!/usr/bin/env node
// ==================== gen-pane-admission.mjs — 平板分栏「第二栏实体内容」准入标尺 (L0) ====================
// 背景：§7.15 把「≥1 个 760px 断点」列为适配面验收条件后，曾出现把单列容器硬套
//       1fr 1fr 造出第二栏、实际无第二栏内容的「为分栏而分栏」（§7.21/§7.25 实证）。
// 口径：报告级并行段，与 A–I / V / J / K / D / S 各段独立；不进 ITEM_KEYS、不进 hardFailures，
//       不改任何既有阈值。只做「声明 ↔ 实体内容」的静态对账与基线回退守护。
// 判据（全部取 760px 断点块内 CSS，不读注释、不臆造运行时 DOM）：
//   P1 双轨声明   : grid-template-columns 顶层轨道数 ≥ 2
//   P2 第二栏实体 : 断点块内存在第二栏落位证据，任一即可——
//                   (a) grid-column:2 / nth-child(2) 带落位；
//                   (b) grid-template-areas 至少一行含 ≥2 个区域 token（driving/stt/radio 同构）；
//                   (c) 块内 grid-area/grid-row 落位规则 ≥2 且 P1 成立；
//                   (d) 侧栏类选择器规则带布局属性且块内规则 ≥2（容器自身声明 gtc 不算侧栏）；
//                   (e) 断点块内除 gtc 声明规则外另有 ≥1 条子块选择器规则（reaction：.rx-cards/.rx-history）；
//                   (f) 容器选择器命中内容集合语义（list/grid/cards/items/feed/wall）且块内含 gap
//                       （stocks：#stocksList 20 张卡按双轨铺开，属内容网格非假分栏）。
//                   (e)(f) 由 §7.27 浏览器几何复核确认，静态 CSS 证据可自证。
//   P3 整行跨列   : 仅作信息列曝光（grid-column: 1/-1），不作否决——顶栏跨列是 AOSP 合理语义
// 分档：成立(P1∧P2) / 待复核(P1∧¬P2) / 单列声明(有断点但 P1 不成立) / 无断点(无 760 块)
// 纪律：单真源禁手改；--check 逐字节对账；基线回退闸只许朝「成立」收敛（掉线即 rc=1）。
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const APPS_DIR = join(ROOT, 'aosp-desktop', 'apps');
const AUDITS = join(ROOT, 'docs', 'audits');
const OUT_JSON = join(AUDITS, 'pane-admission.json');
const OUT_MD = join(AUDITS, 'pane-admission.md');
const BASELINE = join(AUDITS, 'pane-admission-baseline.json');
const ISSUE = 300;
const BREAKPOINT = '760px';
const SIDE_HINT = /(?:side|panel|detail|rail|aside|preview|info|list|pane|content|editor|board|board-side)/i;

/** 取 @media(...760px...) {...} 的花括号配平块 */
function mediaBlocks(src) {
  const out = [];
  const re = /@media\s*\([^)]*760px[^)]*\)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length, depth = 1, j = i;
    while (j < src.length && depth) {
      if (src[j] === '{') depth++;
      else if (src[j] === '}') depth--;
      j++;
    }
    out.push(src.slice(i, j - 1));
  }
  return out;
}

/** 顶层轨道切分：minmax(...) / clamp(...) / calc(...) 内部空格不算分隔符 */
function topTracks(value) {
  let depth = 0, cur = '', out = [];
  for (const ch of value) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter((t) => t && t !== '/');
}

/** 块内独立 CSS 规则数（按 {} 配对粗计，够作「实体内容」证据，不冒充精确解析） */
function ruleBlocks(block) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(block))) out.push({ sel: m[1].trim(), body: m[2] });
  return out;
}

function auditApp(dir) {
  const file = join(APPS_DIR, dir, 'index.html');
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  const src = readFileSync(file, 'utf8');
  const blocks = mediaBlocks(src);
  const base = { id: dir, blocks: blocks.length, tracks: 0, p1: false, p2: false, p3: true, rules: 0 };
  if (!blocks.length) return { ...base, tier: '无断点' };
  const css = blocks.join('\n');
  const rules = ruleBlocks(css);
  let maxTracks = 0;
  for (const m of css.matchAll(/grid-template-columns\s*:\s*([^;]+);/g)) {
    maxTracks = Math.max(maxTracks, topTracks(m[1]).length);
  }
  const p1 = maxTracks >= 2;
  const cross = /(?:grid-column|grid-area)\s*:\s*1\s*\/\s*-1\b/.test(css);
  // (a) 显式第二栏落位
  const secondColumn = /grid-column\s*:\s*2\b/.test(css) || /:nth-child\(\s*2\s*\)/.test(css);
  // (b) grid-template-areas 单行 ≥2 区域 token
  const areas = [...css.matchAll(/grid-template-areas\s*:\s*([^;]+);/g)]
    .flatMap((m) => [...m[1].matchAll(/["']([^"']+)["']/g)].map((q) => q[1].trim().split(/\s+/).length))
    .some((n) => n >= 2);
  // (c) 多规则区域落位
  const areaRules = rules.filter((r) => /grid-(?:area|row|column)\s*:/.test(r.body)).length;
  // (d) 侧栏类选择器带布局属性
  const sideRules = rules.filter((r) => SIDE_HINT.test(r.sel) && !/grid-template-columns/.test(r.body) && /(?:width|flex|grid|display|padding|margin|border)/.test(r.body));
  // (e) 除 gtc 声明规则外另有子块选择器规则
  const gtcRule = rules.filter((r) => /grid-template-columns\s*:/.test(r.body));
  const otherRules = rules.filter((r) => !/grid-template-columns\s*:/.test(r.body) && r.sel && !/^from$|^to$|^\d+%$/.test(r.sel));
  const childBlockRules = otherRules.length >= 1 && gtcRule.length >= 1;
  // (f) 内容集合语义容器 + gap
  const COLLECTION_SEL = /(?:list|grid|cards|items|feed|wall|tiles|shortcuts)/i;
  const collectionEvidence = gtcRule.some((r) => COLLECTION_SEL.test(r.sel)) && /\bgap\s*:/.test(css);
  const p2 = secondColumn || areas || (areaRules >= 2 && p1) || (sideRules.length >= 1 && rules.length >= 2)
    || childBlockRules || collectionEvidence;
  const p3 = !cross; // 信息列：true=块内无整行跨列
  const tier = p1 ? (p2 ? '成立' : '待复核') : '单列声明';
  return { ...base, tracks: maxTracks, p1, p2, p3, rules: rules.length, tier };
}

const apps = readdirSync(APPS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
  .map((d) => auditApp(d.name))
  .filter(Boolean)
  .sort((a, b) => a.id.localeCompare(b.id));

const tally = { '成立': 0, '待复核': 0, '单列声明': 0, '无断点': 0 };
for (const a of apps) tally[a.tier]++;

const data = {
  generator: 'scripts/gen-pane-admission.mjs',
  issue: ISSUE,
  note: '平板分栏「第二栏实体内容」准入标尺（L0）；报告级并行段，不进 ITEM_KEYS / hardFailures，不改既有阈值',
  discipline: '单真源禁手改；--check 逐字节对账；基线回退闸只许朝「成立」收敛',
  breakpoint: BREAKPOINT,
  keys: { P1: '双轨声明', P2: '第二栏实体（含子块规则 / 内容网格证据）', P3: '无整行跨列（信息列，不否决）' },
  tiers: ['成立', '待复核', '单列声明', '无断点'],
  appsCount: apps.length,
  tally,
  apps,
};

const jsonText = JSON.stringify(data, null, 2) + '\n';
let md = `# 平板分栏准入对账（L0 · #${ISSUE}）\n\n`
  + `> 本报告由 \`scripts/gen-pane-admission.mjs\` 单真源生成，禁手改；\n`
  + `> \`--check\` 逐字节对账，基线回退闸只许朝「成立」收敛。\n`
  + `> 与 A–I / V / J / K / D / S 各段并行独立，不进 ITEM_KEYS、不进 hardFailures。\n\n`
  + `断点口径：\`@media (min-width:${BREAKPOINT})\` 块内 CSS。`;
md += `判据 P1 双轨声明 / P2 第二栏实体 / P3 整行跨列（仅曝光）；分档 成立(P1∧P2) / 待复核(P1∧¬P2) / 单列声明 / 无断点。\n\n`;
md += `## 汇总\n\n| 档 | 数 |\n|---|---|\n`;
for (const t of data.tiers) md += `| ${t} | ${tally[t]} |\n`;
md += `\n应用总数 ${apps.length}。\n\n## 明细\n\n| 应用 | 断点块 | 最大轨数 | P1 | P2 | P3 | 规则数 | 档 |\n|---|---|---|---|---|---|---|---|\n`;
for (const a of apps) {
  md += `| ${a.id} | ${a.blocks} | ${a.tracks} | ${a.p1 ? '✓' : '—'} | ${a.p2 ? '✓' : '—'} | ${a.p3 ? '✓' : '—'} | ${a.rules} | ${a.tier} |\n`;
}
md += `\n口径边界：静态 CSS 启发式对账，不读取运行时 DOM；「待复核」是候选清单，不是自动违规判定；P3 仅作信息列，顶栏整行跨列属 AOSP 合理语义。(e)(f) 判据已由 §7.27 浏览器几何复核确认。\n`;

if (!process.argv.includes('--write-baseline') && !process.argv.includes('--check')) {
  writeFileSync(OUT_JSON, jsonText);
  writeFileSync(OUT_MD, md);
  if (!existsSync(BASELINE)) {
    writeFileSync(BASELINE, JSON.stringify({ note: 'L0 开卡水位：曾成立项掉线即硬失败', apps: apps.filter((a) => a.tier === '成立').map((a) => a.id) }, null, 2) + '\n');
  }
  console.log(`[pane-admission] 生成 ${relative(ROOT, OUT_JSON)} + ${relative(ROOT, OUT_MD)}（${apps.length} 应用；成立 ${tally['成立']} / 待复核 ${tally['待复核']} / 单列声明 ${tally['单列声明']} / 无断点 ${tally['无断点']}）`);
  process.exit(0);
}

if (process.argv.includes('--write-baseline')) {
  writeFileSync(BASELINE, JSON.stringify({ note: 'L0 开卡水位：曾成立项掉线即硬失败', apps: apps.filter((a) => a.tier === '成立').map((a) => a.id) }, null, 2) + '\n');
  console.log('[pane-admission] 基线已写入');
  process.exit(0);
}

// --check：逐字节对账 + 基线回退闸
let drift = 0;
if (!existsSync(OUT_JSON) || readFileSync(OUT_JSON, 'utf8') !== jsonText) { console.error('[pane-admission] FAIL json 漂移'); drift++; }
if (!existsSync(OUT_MD) || readFileSync(OUT_MD, 'utf8') !== md) { console.error('[pane-admission] FAIL md 漂移'); drift++; }
if (existsSync(BASELINE)) {
  const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const now = new Set(apps.filter((a) => a.tier === '成立').map((a) => a.id));
  const lost = (base.apps || []).filter((id) => !now.has(id));
  if (lost.length) { console.error(`[pane-admission] FAIL 基线回退（成立→掉线）：${lost.join(', ')}`); drift++; }
}
if (drift) { console.error(`[pane-admission] --check 失败 ${drift} 项`); process.exit(1); }
console.log('[pane-admission] --check OK（逐字节一致，基线无回退）');
