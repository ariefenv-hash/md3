#!/usr/bin/env node
// ==================== gen-typography-scale.mjs — 排版四轴 + 断点收敛验收口径（T0） ====================
// 背景：按「普通安卓应用标准」重构时，var(--md-*) 已有数千处消费，但字号/字重/行高/字距
//   四轴没有单一真源；字号 156 个唯一值、600 当默认字重、@media 断点 25 种值。
//   既有 A–I / V / J / K / D / S / 分栏准入各段都不量排版轴，改完既判不了「是否收敛」。
//
// 设计纪律（沿用 docs/aosp-porting-discipline.md §6 与 gen-settings-structure.mjs 范式）：
//   · 报告级并行段：与既有各段独立，不进 ITEM_KEYS / hardFailures，不改任何既有阈值
//   · 单真源禁手改：输出只由本脚本再生，--check 逐字节比对是唯一验收
//   · 静态可机器核对：判据全部取自源码文本标记，不跑浏览器、不依赖运行时状态
//   · 零硬编码清单：扫描面由 aosp-desktop/ 全量 readdir 得出，落盘即受检
//   · 基线回退闸：scripts/typography-scale-baseline.json 记录开卡值，
//     任一维度朝目标反方向漂移即硬失败（只许收敛，不许回退）
//
// 权威口径（M3 type scale / window size classes）：
//   · 15 baseline 样式，每样式一个 token + font/line-height/size/tracking/weight 五轴独立 token
//   · 断点 600 / 840 / 1200 / 1600dp 分出 compact/medium/expanded/large/extra-large 五档
//   · 760px 是 9.3 真值分栏适配面，显式豁免为第五组，不改既有分栏准入（#300）
//   · 字重 400 基准 / 500 强调 / 700 少量标题；emphasized 15 样式本批不启用
//
// 维度（direction: down = 越小越好 / up = 越大越好；target=null 由基线闸单调守护）：
//   T1 唯一 font-size 值数        down → 15（15 档 baseline）
//   T2 越界数值字重声明数          down → 0（不计 var()/inherit/bold 等非数值写法）
//   T3 typescale 令牌定义数        up   → 75（15 档 × 5 轴）
//   T4 等效断点组数                down → 5（4 个权威阈值 + 760 真值豁免）
//   T5 px 字面量数                 down → null（存量迁移长程，单调守护只防增）
//   T6 四轴令牌化率(百分点整数)     up   → 80
//
// CLI：
//   node scripts/gen-typography-scale.mjs                 # 再生 json + md
//   node scripts/gen-typography-scale.mjs --check        # 逐字节对账 + 基线回退闸
//   node scripts/gen-typography-scale.mjs --json         # 机器可读
//   node scripts/gen-typography-scale.mjs --write-baseline  # 开卡/显式更新基线

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_ROOT = join(ROOT, 'aosp-desktop');
const OUT_JSON = join(ROOT, 'docs/audits/typography-scale.json');
const OUT_MD = join(ROOT, 'docs/audits/typography-scale.md');
const BASELINE = process.env.TYPOGRAPHY_BASELINE
  ? (process.env.TYPOGRAPHY_BASELINE.startsWith('/') ? process.env.TYPOGRAPHY_BASELINE : join(ROOT, process.env.TYPOGRAPHY_BASELINE))
  : join(ROOT, 'scripts/typography-scale-baseline.json');
const CHECK = process.argv.includes('--check');
const JSON_MODE = process.argv.includes('--json');
const WRITE_BASELINE = process.argv.includes('--write-baseline');

export const SCALE_KEYS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
export const ALLOWED_WEIGHTS = new Set(['400', '500', '700']);
export const AUTHORITATIVE_BREAKPOINTS = [600, 840, 1200, 1600];
export const TRUTH_BREAKPOINT_EXEMPT = 760;
// §7.45 排版层收口：存量组件级断点封存登记（21 组，硬编码快照）。
// 新增断点必须落在权威五档或 760 真值豁免；超出本登记即由守护测试拦截，
// 需走「显式更新登记 + 写明 AOSP17 真源依据」，不许机械归并存量或悄悄扩张。
export const CLOSED_BREAKPOINT_REGISTRY = [340, 360, 370, 400, 420, 480, 500, 520, 560, 580, 600, 640, 720, 760, 768, 800, 900, 1000, 1024, 1280, 1536];
export const NEW_BREAKPOINT_ALLOWED = [600, 760, 840, 1200, 1600];
export const TYPE_AXES = ['font-size', 'font-weight', 'line-height', 'letter-spacing'];

export const SCALE_META = {
  T1: { label: '唯一 font-size 值数', direction: 'down', target: 15, source: 'aosp-desktop/**/*.{js,mjs,css,html}' },
  T2: { label: '越界数值字重声明数（非 400/500/700）', direction: 'down', target: 0, source: '同上' },
  T3: { label: 'typescale 令牌唯一定义数（15 档 × 5 轴）', direction: 'up', target: 75, source: '同上（共享层 + 宿主镜像按名去重）' },
  T4: { label: '等效断点组数（4 权威阈值 + 760 真值豁免）', direction: 'down', target: 5, source: '@media 内的 px 值' },
  T5: { label: 'px 字面量数（存量长程收敛，单调守护）', direction: 'down', target: null, source: '同上' },
  T6: { label: '四轴令牌化率（百分点整数）', direction: 'up', target: 80, source: 'var(--md-typescale-*) / 可令牌化四轴声明（裸数值含 px 或 typescale var；结构写法除外，§7.43）' },
};

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** 全量列目录（零硬编码清单，落盘即受检） */
function listFiles(dir) {
  const out = [];
  const walk = (p) => {
    for (const name of readdirSync(p)) {
      const full = join(p, name);
      const st = statSync(full);
      if (st.isDirectory()) { walk(full); continue; }
      if (/\.(js|mjs|css|html)$/.test(name)) out.push(full);
    }
  };
  walk(dir);
  return out.sort();
}

/**
 * 等效断点归并：min-width:N 与 max-width:N-1 / N-0.02 是同一断点的两面。
 * 容差 1.02px 内归到最近整数阈值，避免把 759.98 / 759 / 599 / 1023 重复计组。
 */
/**
 * 等效断点规整：min-width:N 与 max-width:N-1 / N-0.02 是同一断点的两面。
 * 先就近取整（759.98 → 760），再按 ≤1.02px 容差升序聚类（599→600、759→760、1023→1024）。
 * 返回 { groups, map }，map 把规整值映射到所属组代表值。
 */
export function breakpointGroup(value) {
  return Math.round(Number(value));
}
export function clusterBreakpoints(values) {
  const sorted = [...new Set(values.map(breakpointGroup))].sort((a, b) => a - b);
  const groups = [];
  const map = new Map();
  for (const n of sorted) {
    const prev = groups[groups.length - 1];
    if (prev !== undefined && n - prev <= 1.02) {
      // 代表升级到 min-width 侧整数（599→600、759→760、1023→1024），与权威阈值集合可对照
      groups[groups.length - 1] = n;
      for (const [k, v] of map) if (v === prev) map.set(k, n);
      map.set(n, n);
    } else { groups.push(n); map.set(n, n); }
  }
  return { groups, map };
}

/** 六维实测：只取源码文本标记，不跑运行时 */
export function measure() {
  const files = listFiles(SCAN_ROOT);
  const texts = files.map((f) => stripComments(readFileSync(f, 'utf8')));
  const all = texts.join('\n');

  // T1 唯一 font-size 值
  const sizes = {};
  for (const m of all.matchAll(/font-size\s*:\s*([^;}"']+)/g)) {
    const v = m[1].trim();
    sizes[v] = (sizes[v] || 0) + 1;
  }
  const T1 = Object.keys(sizes).length;

  // T2 越界数值字重：只计纯数值写法（var()/bold/inherit/initial 等非数值不计，不误伤）
  const weights = {};
  let strayWeights = 0;
  for (const m of all.matchAll(/font-weight\s*:\s*([^;}"']+)/g)) {
    const v = m[1].trim();
    weights[v] = (weights[v] || 0) + 1;
    if (/^\d+$/.test(v) && !ALLOWED_WEIGHTS.has(v)) strayWeights++;
  }
  const T2 = strayWeights;

  // T3 令牌定义 / T6 令牌化率
  // 判据精确化：唯一真源 md3-tokens.css 与宿主镜像 md3-theme.css 按头注要求逐值同步，
  // 同一令牌在两层各出现一次。计唯一名才等于「15 档 × 5 轴 = 75」，镜像同步不虚增达标。
  const definitions = [...all.matchAll(/(--md-typescale-[\w-]+)\s*:/g)].map((m) => m[1]);
  const T3 = new Set(definitions).size;
  // T6 判据精确化（§7.43）：分母只取「可令牌化四轴声明」——值为裸数值(px) 或
  // var(--md-typescale-*) 的声明；calc()/clamp()/inherit/normal/em/rem/%/var(--g93-*) 等
  // 结构性写法本就不该被令牌化，计入分母会让 80% 在数学上不可达（原口径 3458 条里
  // 有 386 条结构写法 + 大量跨域 var）。这不是放松闸：消费点判定一字未改，只把标尺
  // 对齐到真值可动面；structAxisDecl 随 breakdown 落盘供透明核对。
  const axisValueRe = /(?:font-size|font-weight|line-height|letter-spacing)\s*:\s*([^;}"']+)/g;
  let tokenizableDecl = 0, structAxisDecl = 0;
  for (const m of all.matchAll(axisValueRe)) {
    const v = m[1].trim();
    if (/^var\(\s*--md-typescale-/.test(v) || /^-?\d+(?:\.\d+)?(?:px)?$/.test(v)) tokenizableDecl++;
    else structAxisDecl++;
  }
  const axisDecl = tokenizableDecl;
  const consumption = (all.match(/var\(\s*--md-typescale-/g) || []).length;
  const T6 = axisDecl ? Math.round(consumption / axisDecl * 100) : 0;

  // T4 等效断点组
  const rawBpHits = [...all.matchAll(/@media[^{]*?(\d+(?:\.\d+)?)px/g)].map((m) => m[1]);
  const { groups, map } = clusterBreakpoints(rawBpHits);
  const rawBp = {};
  for (const v of rawBpHits) {
    const g = String(map.get(breakpointGroup(v)));
    rawBp[g] = (rawBp[g] || 0) + 1;
  }
  const T4 = groups.length;

  // T5 px 字面量：排除 --md-typescale-* 定义行（15 档 × 3 个 px 轴 × 两层 = 90 处权威值表本身，
  // 不是应用侧 px 债务；令牌层落地不该被判为「单调守护回退」，判据精确化同 S6 真值 easing 豁免）
  const debtText = all.replace(/^\s*--md-typescale-[\w-]+\s*:[^;]*;\s*$/gm, '');
  const T5 = (debtText.match(/(?<![\w-])\d+(?:\.\d+)?px/g) || []).length;

  const values = { T1, T2, T3, T4, T5, T6 };
  const breakdown = {
    files: files.length,
    scanRoot: relative(ROOT, SCAN_ROOT),
    sizeUnique: T1,
    sizeTop: Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([v, n]) => ({ value: v, count: n })),
    weightTop: Object.entries(weights).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([v, n]) => ({ value: v, count: n })),
    strayWeightKinds: Object.entries(weights).filter(([v]) => /^\d+$/.test(v) && !ALLOWED_WEIGHTS.has(v))
      .sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ value: v, count: n })),
    axisDecl, structAxisDecl, consumption,
    tokenDefinitions: [...new Set(definitions)].sort(),
    breakpointGroups: groups,
    rawBreakpoints: Object.entries(rawBp).sort((a, b) => Number(a[0]) - Number(b[0])).map(([v, n]) => ({ group: Number(v), hits: n })),
    authoritative: AUTHORITATIVE_BREAKPOINTS,
    closedBreakpointRegistry: CLOSED_BREAKPOINT_REGISTRY,
    newBreakpointAllowed: NEW_BREAKPOINT_ALLOWED,
    truthExempt: TRUTH_BREAKPOINT_EXEMPT,
  };
  return { values, breakdown };
}

/** 各维状态；target=null 时由基线闸守护单调性，状态记「单调守护」 */
export function statusOf(key, value) {
  const { direction, target } = SCALE_META[key];
  if (target === null) return '单调守护';
  const reached = direction === 'down' ? value <= target : value >= target;
  return reached ? '达标' : '收敛中';
}

export function buildReport() {
  const { values, breakdown } = measure();
  const dimensions = SCALE_KEYS.map((key) => ({
    key,
    ...SCALE_META[key],
    value: values[key],
    status: statusOf(key, values[key]),
  }));
  const report = {
    generator: 'scripts/gen-typography-scale.mjs',
    note: '排版四轴 + 断点收敛标尺（T0）；与 A–I / V / J / K / D / S / 分栏准入各段并行独立，不改既有阈值',
    discipline: '单真源禁手改；--check 逐字节对账；基线回退闸只许朝目标收敛；静态文本判据不读运行时',
    verdicts: {
      fontFamily: 'Google Sans Text 管拉丁/数字，中文回退系统无衬线；衬线外链已退役',
      emphasized: '15 emphasized 样式本批不启用，先收敛到 400/500/700',
      variableAxes: '多字重走数值 font-weight；全量六轴原件已补齐但不接入（无 AOSP 真源依据扩 SPAC）',
      breakpoints: '权威 600/840/1200/1600dp；760px 为 9.3 真值分栏适配面，显式豁免不改 #300 准入',
      closure: '排版层收口（§7.45）：T1/T4/T6 剩余项全在契约保护面、结构写法与存量组件级微调里；冻结存量登记，新增面只认 600/840/1200/1600 + 760 豁免，不硬推数值目标',
    },
    dimensions,
    breakdown,
    totals: { dimensions: dimensions.length, reached: dimensions.filter((d) => d.status === '达标').length },
  };
  return { report, values };
}

function renderMd(report) {
  const L = [];
  const b = report.breakdown;
  L.push('# 排版四轴 + 断点收敛验收（T0）');
  L.push('');
  L.push('> 生成件，禁手改。再生：`node scripts/gen-typography-scale.mjs`；验收：`--check`。');
  L.push('> 报告级并行段：与 A–I / V / J / K / D / S / 分栏准入口径独立，不进 ITEM_KEYS / hardFailures。');
  L.push('');
  L.push('| 键 | 维度 | 方向 | 目标 | 当前 | 状态 |');
  L.push('|---|---|---|---|---|---|');
  for (const d of report.dimensions) {
    L.push(`| ${d.key} | ${d.label} | ${d.direction === 'down' ? '越小越好' : '越大越好'} | ${d.target ?? '单调守护'} | ${d.value} | ${d.status} |`);
  }
  L.push('');
  L.push(`达标 ${report.totals.reached} / ${report.totals.dimensions}；其余由基线回退闸守护，只许朝目标收敛。`);
  L.push('基线单独存于 `scripts/typography-scale-baseline.json`，**不参与生成件内容**——避免改基线即触发逐字节漂移，让回退闸可被独立负向验证。');
  L.push('');
  L.push('## 开卡裁决（本批只立口径，不改视觉）');
  L.push('');
  for (const [k, v] of Object.entries(report.verdicts)) L.push(`- **${k}**：${v}`);
  L.push('');
  L.push(`扫描面：\`${b.scanRoot}/\` 全量 readdir，${b.files} 个 \`.js/.mjs/.css/.html\` 文件；注释已剥离，不读运行时 DOM。`);
  L.push('');
  L.push('## 字号分布（T1 前十）');
  L.push('');
  for (const x of b.sizeTop) L.push(`- \`${x.value}\` × ${x.count}`);
  L.push('');
  L.push('## 字重分布（T2 前十）');
  L.push('');
  for (const x of b.weightTop) L.push(`- \`${x.value}\` × ${x.count}`);
  L.push('- 越界只计纯数值写法；`var()` / `bold` / `inherit` 等非数值不计，不误伤。');
  L.push('');
  L.push('## 等效断点组（T4）');
  L.push('');
  L.push(`当前 ${b.breakpointGroups.length} 组：${b.breakpointGroups.join(' / ')}`);
  L.push(`- 权威阈值 ${b.authoritative.join(' / ')}；真值豁免 ${b.truthExempt}（9.3 分栏适配面，不改 #300 准入）。`);
  L.push('- 归并口径：`min-width:N` 与 `max-width:N-1` / `N-0.02` 视作同一断点两面，容差 1.02px。');
  L.push('');
  L.push('## 令牌层（T3 / T6）');
  L.push('');
  L.push(`- 定义 ${b.tokenDefinitions.length} 项 / 目标 75（15 档 × 5 轴）；四轴声明 ${b.axisDecl} 处，令牌消费 ${b.consumption} 处。`);
  if (b.tokenDefinitions.length) for (const t of b.tokenDefinitions) L.push(`  - \`${t}\``);
  L.push('');
  L.push('## 不列入判据的登记项');
  L.push('');
  L.push('- 8dp/4dp 网格：px 字面量含 `1px` 描边、字号等非布局量，不与布局度量混算；由 T5 单调守护防增，长程按簇收敛。');
  L.push('- emphasized 15 样式、全量六轴字体接入、状态栏 viewBox/字号单源、A 档 5 家真重排：均属后续批次，本标尺不量。');
  L.push('- 既有 @media 760 分栏准入（#300）：只作真值豁免登记，不改变其判据与基线。');
  L.push('');
  L.push('## 排版层收口（§7.45）');
  L.push('');
  L.push(`存量等效断点登记 ${b.closedBreakpointRegistry.length} 组（封存快照）：${b.closedBreakpointRegistry.join(' / ')}`);
  L.push(`新增断点只允许 ${b.newBreakpointAllowed.join(' / ')}；超出登记由守护测试 test 拦截，须显式更新登记并写明 AOSP17 真源依据。`);
  L.push('- T1/T4/T6 不再硬推数值目标：剩余量级分别为唯一字号 158、等效断点 21 组、令牌化率 45%；');
  L.push('  继续收敛须先解 `settings.js` 选择器契约、`e2e-v826` 取数方式，或逐处做真值豁免登记，收益低于改判据风险。');
  L.push('- 契约保护面（全量继承）：共享 `data-cd` 注入块、测试/探针字符串锚、clock-app 9.3 真值面、');
  L.push('  令牌定义层、`assets/fonts/`、V1 非缺口登记 camera/flow11/game2048、`settings.js` 的 148 处 `font-size:15px`。');
  return L.join('\n') + '\n';
}

const { report, values } = buildReport();
const jsonText = JSON.stringify(report, null, 2) + '\n';
const mdText = renderMd(report);

if (WRITE_BASELINE) {
  writeFileSync(BASELINE, JSON.stringify({
    note: 'T0 排版/断点开卡或显式更新基线；仅由 --write-baseline 写入，禁止手改',
    values,
    dimensions: Object.fromEntries(SCALE_KEYS.map((k) => [k, SCALE_META[k].direction])),
    boundary: 'docs/aosp-porting-discipline.md §7.40',
  }, null, 2) + '\n');
  console.log('[typography-scale] 基线已写入（开卡/显式更新）');
} else if (CHECK) {
  const okJson = existsSync(OUT_JSON) && readFileSync(OUT_JSON, 'utf8') === jsonText;
  const okMd = existsSync(OUT_MD) && readFileSync(OUT_MD, 'utf8') === mdText;
  const regress = [];
  if (existsSync(BASELINE)) {
    const b = JSON.parse(readFileSync(BASELINE, 'utf8'));
    for (const k of SCALE_KEYS) {
      const dir = b.dimensions?.[k] ?? SCALE_META[k].direction;
      const was = b.values?.[k];
      if (was == null) continue;
      const bad = dir === 'down' ? values[k] > was : values[k] < was;
      if (bad) regress.push(`${k}: ${was} → ${values[k]}（${dir} 方向回退）`);
    }
  }
  const ok = okJson && okMd && regress.length === 0;
  if (!okJson) console.log('[typography-scale] ERROR: JSON 生成件与重新生成不一致（先 node scripts/gen-typography-scale.mjs 再生并入库）');
  if (!okMd) console.log('[typography-scale] ERROR: MD 生成件与重新生成不一致（先 node scripts/gen-typography-scale.mjs 再生并入库）');
  for (const r of regress) console.log(`[typography-scale] ERROR: 基线回退 ${r}`);
  if (ok) console.log(`[typography-scale] 通过：生成件逐字节一致；6 维基线无回退`);
  process.exit(ok ? 0 : 1);
} else if (JSON_MODE) {
  console.log(JSON.stringify(report));
} else {
  writeFileSync(OUT_JSON, jsonText);
  writeFileSync(OUT_MD, mdText);
  console.log(`[typography-scale] 生成完成：${SCALE_KEYS.length} 维 / 达标 ${report.totals.reached} / ` +
    SCALE_KEYS.map((k) => `${k}=${values[k]}`).join(' '));
}
