#!/usr/bin/env node
// ==================== gen-content-density.mjs — 应用内容密度验收口径（P0 内容开刀基准） ====================
// 背景：既有质量评分卡 A–I 量接入规范、视觉基线 V 段量视觉契约，二者都不量「打开之后
//   有多少内容」。后段应用规范面全绿却仍是单屏一张卡，即门禁结构性盲区。本件补内容层
//   验收面，与 A–I / V / J / K / O 各段并行独立，不改任何既有阈值与分数语义。
//
// 设计纪律（沿用 docs/test-naming-evergreen.md 与 aosp-porting-discipline.md）：
//   · 单真源禁手改：输出只由本脚本 --write 再生，--check 逐字节比对是唯一验收
//   · 全量扫描：readdir 遍历 apps/ 全部目录，零硬编码应用清单，落盘即受检
//   · 静态可机器核对：判据全部取自源码文本标记，不跑浏览器、不依赖运行时状态
//   · 基线回退闸：scripts/content-density-baseline.json 记录开卡时各应用通过项，曾达标项掉线即硬失败
//   · 直接内容面：禁止「图标网格首页 + 大标题 + 点图标才进内容」的启动壳；打开即展示内容
//
// 排版旁证（A 层，仅作口径出处不改判据）：DeskClock 9.3 反编译资产
//   docs/reference/deskclock-9.3/axml-text/ 含 ic_tab_clock / ic_tab_stopwatch 插值器与
//   fragment_bedtime 主面，即 tab 用于内容切换而非应用启动器；官方 Web 版按全局铁律仍为 C 层。
//
// CLI：
//   node scripts/gen-content-density.mjs            # 再生 json + md
//   node scripts/gen-content-density.mjs --check    # 逐字节对账
//   node scripts/gen-content-density.mjs --json     # 机器可读（测试消费）
//   node scripts/gen-content-density.mjs --write-baseline  # 开卡/更新基线水位

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APPS = join(ROOT, 'aosp-desktop/apps');
const OUT_JSON = join(ROOT, 'docs/audits/content-density.json');
const OUT_MD = join(ROOT, 'docs/audits/content-density.md');
const BASELINE = join(ROOT, 'scripts/content-density-baseline.json');
const CHECK = process.argv.includes('--check');
const JSON_MODE = process.argv.includes('--json');
const WRITE_BASELINE = process.argv.includes('--write-baseline');

export const DENSITY_KEYS = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];
export const DENSITY_LABELS = {
  D1: '次级内容面', D2: '内容切换导航', D3: '内容承载点',
  D4: '空状态', D5: '静态内容条目', D6: '直接内容面',
};
export const TIER = { STANDARD: '达标', THIN: '偏薄', SEVERE: '严重' };

const EMPTY_WORDS = /empty-state|暂无|尚无|尚未|空状态|数据为空|选择一|没有记录|无记录|开始播放|点按开始|选择一首/;
const LAUNCHER_RE = /data-cd-launcher|app-launcher|icon-grid|launcher-grid|app-drawer/;
const SCAN_EXT = /\.(html|css|js|mjs)$/;

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** 合并应用目录源码文本（跳过 vendor 与压缩件，与评分卡扫描口径一致） */
export function readAppText(dir) {
  const parts = [];
  const walk = (p) => {
    for (const name of readdirSync(p)) {
      const full = join(p, name);
      const st = statSync(full);
      if (st.isDirectory()) { if (name !== 'vendor') walk(full); continue; }
      if (!SCAN_EXT.test(name) || /\.min\./.test(name)) continue;
      parts.push(readFileSync(full, 'utf8'));
    }
  };
  walk(dir);
  return parts.join('\n');
}

/** 六项判据：全部静态可核对，text 为应用目录合并源码 */
export function densityOf(text) {
  const bare = stripComments(text);
  const count = (re) => (bare.match(re) || []).length;
  const panes = count(/data-cd-pane\b/g);
  const nav = count(/data-cd-nav\b/g);
  const tabs = count(/data-cd-tab\b/g);
  const carriers = count(/data-cd-list\b/g) + count(/data-cd-stat\b/g) + count(/data-cd-detail\b/g);
  const entries = count(/data-cd-entry\b/g);
  const anchors = count(/<(?:button|a|input|select|textarea)\b|onclick=|role=["']button/gi);
  const checks = {
    D1: panes >= 2,
    D2: nav >= 1 && tabs >= 2,
    D3: carriers >= 3,
    D4: /data-cd-empty\b/.test(bare) || EMPTY_WORDS.test(bare),
    D5: entries >= 6,
    D6: !LAUNCHER_RE.test(bare) && !/data-cd-pane[^>]*\bhidden\b/.test(bare),
  };
  const detail = { panes, nav, tabs, carriers, entries, anchors };
  const passed = DENSITY_KEYS.filter((k) => checks[k]);
  const score = passed.length;
  return {
    checks, detail, passed, failed: DENSITY_KEYS.filter((k) => !checks[k]), score,
    tier: score >= 5 ? TIER.STANDARD : score >= 3 ? TIER.THIN : TIER.SEVERE,
  };
}

export function findRegressions(apps, baseline) {
  const out = [];
  for (const a of apps) {
    const prior = baseline[a.id];
    if (!prior) continue;
    for (const k of prior) if (!a.passed.includes(k)) out.push({ id: a.id, key: k });
  }
  return out;
}

export function listApps() {
  return readdirSync(APPS).filter((n) => {
    const p = join(APPS, n);
    return statSync(p).isDirectory() && n !== '_shared';
  }).sort();
}

export function build() {
  const apps = listApps().map((id) => {
    const r = densityOf(readAppText(join(APPS, id)));
    return { id, ...r };
  });
  const tally = { [TIER.STANDARD]: 0, [TIER.THIN]: 0, [TIER.SEVERE]: 0 };
  apps.forEach((a) => { tally[a.tier]++; });
  return {
    generated_by: 'scripts/gen-content-density.mjs',
    issue: 'P0 内容密度验收口径（不改质量评分卡 A–I / 视觉 V / J / K 阈值）',
    keys: DENSITY_KEYS,
    labels: DENSITY_LABELS,
    thresholds: { standard: 5, thin: 3 },
    appsCount: apps.length,
    tally,
    apps,
  };
}

function renderMd(d) {
  const L = [];
  L.push('# 应用内容密度验收表（P0 生成件）');
  L.push('');
  L.push('> 由 `scripts/gen-content-density.mjs` 单真源生成，禁手改；`--check` 逐字节对账。');
  L.push('> 本表与质量评分卡 A–I、视觉基线 V 段并行独立，不改既有阈值与分数语义。');
  L.push('');
  L.push(`扫描应用目录 **${d.appsCount}** 个（全量遍历，零硬编码清单）。`);
  L.push('');
  L.push('| 分档 | 数量 |');
  L.push('|---|---:|');
  for (const k of [TIER.STANDARD, TIER.THIN, TIER.SEVERE]) L.push(`| ${k} | ${d.tally[k]} |`);
  L.push('');
  L.push('## 判据');
  L.push('');
  L.push('| 键 | 维度 | 判据 |');
  L.push('|---|---|---|');
  L.push('| D1 | 次级内容面 | `data-cd-pane` ≥ 2 |');
  L.push('| D2 | 内容切换导航 | `data-cd-nav` ≥ 1 且 `data-cd-tab` ≥ 2 |');
  L.push('| D3 | 内容承载点 | `data-cd-list` / `data-cd-stat` / `data-cd-detail` 合计 ≥ 3 |');
  L.push('| D4 | 空状态 | `data-cd-empty` 或 `empty-state` / 空状态文案 ≥ 1 |');
  L.push('| D5 | 静态内容条目 | `data-cd-entry` ≥ 6 |');
  L.push('| D6 | 直接内容面 | 零启动壳标记，且内容面无初始 `hidden` |');
  L.push('');
  L.push('分档：达标 ≥ 5 / 偏薄 3–4 / 严重 ≤ 2；基线回退闸见 `scripts/content-density-baseline.json`。');
  L.push('');
  L.push('## 逐应用明细');
  L.push('');
  L.push('| 应用 | 分档 | 得分 | 通过 | 缺口 | 内容面 | 导航 | 承载点 | 条目 | 交互锚 |');
  L.push('|---|---|---:|---|---|---:|---:|---:|---:|---:|');
  for (const a of d.apps) {
    L.push(`| ${a.id} | ${a.tier} | ${a.score} | ${a.passed.join(',') || '—'} | ${a.failed.join(',') || '—'} | ${a.detail.panes} | ${a.detail.nav} | ${a.detail.carriers} | ${a.detail.entries} | ${a.detail.anchors} |`);
  }
  return L.join('\n') + '\n';
}

const data = build();
const json = JSON.stringify(data, null, 2) + '\n';
const md = renderMd(data);

if (WRITE_BASELINE) {
  const base = {};
  data.apps.forEach((a) => { base[a.id] = a.passed; });
  writeFileSync(BASELINE, JSON.stringify({ note: '内容密度开卡水位：曾达标项掉线即硬失败', apps: base }, null, 2) + '\n');
  console.log(`[content-density] 基线已写入 ${relative(ROOT, BASELINE)}`);
}

if (CHECK) {
  if (!existsSync(OUT_JSON) || !existsSync(OUT_MD)) {
    console.error('[content-density] --check 失败：盘上生成件缺失'); process.exit(1);
  }
  const drift = (readFileSync(OUT_JSON, 'utf8') !== json ? 1 : 0) + (readFileSync(OUT_MD, 'utf8') !== md ? 1 : 0);
  if (existsSync(BASELINE)) {
    const base = JSON.parse(readFileSync(BASELINE, 'utf8')).apps;
    const reg = findRegressions(data.apps, base);
    if (reg.length) {
      console.error('[content-density] 基线回退：' + reg.map((r) => `${r.id}.${r.key}`).join(', '));
      process.exit(1);
    }
  }
  console.log(drift ? '[content-density] --check 失败：生成件漂移（需再生）' : `[content-density] --check OK（${data.appsCount} 应用逐字节一致，零回退）`);
  process.exit(drift ? 1 : 0);
}

if (JSON_MODE) {
  console.log(json);
} else {
  writeFileSync(OUT_JSON, json);
  writeFileSync(OUT_MD, md);
  console.log(`[content-density] 生成 ${relative(ROOT, OUT_JSON)} + ${relative(ROOT, OUT_MD)}（${data.appsCount} 应用；达标 ${data.tally[TIER.STANDARD]} / 偏薄 ${data.tally[TIER.THIN]} / 严重 ${data.tally[TIER.SEVERE]}）`);
}
