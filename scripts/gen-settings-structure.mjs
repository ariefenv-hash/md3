#!/usr/bin/env node
// ==================== gen-settings-structure.mjs — 设置结构收敛验收口径（P1′） ====================
// 背景：设置簇被拆过 8 轮单源搬迁，主文件仍是 4137 行单体；既有质量评分卡 A–I、
//   视觉基线 V、内容密度 D 都不量「结构是否收敛」。monolith 只曝光行数且 exempt，
//   不能当验收。本件补结构层标尺，与既有各段并行独立，不改任何既有阈值与分数语义。
//
// 设计纪律（沿用 docs/aosp-porting-discipline.md §6 与 gen-content-density.mjs 范式）：
//   · 单真源禁手改：输出只由本脚本再生，--check 逐字节比对是唯一验收
//   · 静态可机器核对：判据全部取自源码文本标记，不跑浏览器、不依赖运行时状态
//   · 基线回退闸：scripts/settings-structure-baseline.json 记录开卡值，
//     任一维度朝目标反方向漂移即硬失败（只许收敛，不许回退）
//   · P4′ 判据精确化：S2 的页模板内联 style= 属运行时 DOM 内容，迁 CSS 需改 DOM 契约
//     （违反 BOUNDARY §4），故由「清零目标」改为基线单调守护；自造样式交 S6 独立量。
//   · 边界约束：真源覆盖不足时只做等价搬迁（见
//     docs/reference/packages-apps-settings/BOUNDARY.md §4），本标尺不量页面真值
//
// 维度（direction: down = 越小越好 / up = 越大越好；target=null 由基线闸单调守护）：
//   S1 主文件行数              down → 3000（gen-monolith-inventory 既有阈值）
//   S2 内联 style= 数          down → 0
//   S3 内联 <script 数         down → 0
//   S4 单源 PAGE_SCRIPT 常量数 up   → null（每轮搬迁只增不减）
//   S5 设置簇独立文件数        up   → null（等价拆分的产物）
//   S6 全簇自造样式残留数      down → 0（P4′ 扩到 settings-pages/*.js 真身，防搬迁漏网）
//
// CLI：
//   node scripts/gen-settings-structure.mjs                # 再生 json + md
//   node scripts/gen-settings-structure.mjs --check        # 逐字节对账 + 基线回退闸
//   node scripts/gen-settings-structure.mjs --json         # 机器可读（测试消费）
//   node scripts/gen-settings-structure.mjs --write-baseline  # 开卡/显式更新基线（随后须再生：基线值参与生成件）

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APPS = join(ROOT, 'aosp-desktop/js/apps');
const MAIN = join(APPS, 'settings.js');
const PAGES_DIR = join(APPS, 'settings-pages');
const CLUSTER_CSS = join(ROOT, 'aosp-desktop/css/settings-two-pane.css');
const OUT_JSON = join(ROOT, 'docs/audits/settings-structure.json');
const OUT_MD = join(ROOT, 'docs/audits/settings-structure.md');
const BASELINE = join(ROOT, 'scripts/settings-structure-baseline.json');
const CHECK = process.argv.includes('--check');
const JSON_MODE = process.argv.includes('--json');
const WRITE_BASELINE = process.argv.includes('--write-baseline');

export const STRUCTURE_KEYS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
export const STRUCTURE_META = {
  S1: { label: '主文件行数', direction: 'down', target: 3000, source: 'aosp-desktop/js/apps/settings.js' },
  S2: { label: '内联 style= 属性数（页模板固有内容，单调守护）', direction: 'down', target: null, source: 'aosp-desktop/js/apps/settings.js' },
  S3: { label: '未单源化内联脚本文本块数', direction: 'down', target: 0, source: 'aosp-desktop/js/apps/settings.js' },
  S4: { label: '单源 PAGE_SCRIPT 常量数', direction: 'up', target: null, source: 'aosp-desktop/js/apps/settings-pages/*.js' },
  S5: { label: '设置簇独立文件数', direction: 'up', target: null, source: 'aosp-desktop/js/apps/settings*' },
  S6: { label: '自造样式残留数（全簇：裸值阴影/装饰渐变/非真值曲线）', direction: 'down', target: 0, source: 'aosp-desktop/js/apps/settings.js + settings-pages/*.js + aosp-desktop/css/settings-two-pane.css' },
};

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** 全量列目录（零硬编码清单，落盘即受检） */
function listFiles(dir, re = /\.(js|mjs|css)$/) {
  const out = [];
  const walk = (p) => {
    for (const name of readdirSync(p)) {
      const full = join(p, name);
      const st = statSync(full);
      if (st.isDirectory()) { walk(full); continue; }
      if (re.test(name)) out.push(full);
    }
  };
  walk(dir);
  return out.sort();
}

/** 结构维度实测：只取源码文本标记，不跑运行时 */
export function measure() {
  const mainRaw = readFileSync(MAIN, 'utf8');
  const main = stripComments(mainRaw);
  const cssRaw = existsSync(CLUSTER_CSS) ? stripComments(readFileSync(CLUSTER_CSS, 'utf8')) : '';

  // S1 行数（与 gen-monolith-inventory 同口径：原始文本行）
  const S1 = mainRaw.split('\n').length - (mainRaw.endsWith('\n') ? 1 : 0);
  // S2 内联 style 属性（含模板串拼接写法 style=\"… 与 style=\"… 两种转义形态）
  const S2 = (main.match(/style=\\?["']/g) || []).length;
  // S3 未单源化的内联脚本文本块数：`<script>` + XXX_PAGE_SCRIPT + `</script>` 是等价搬迁
  // 后必须的拼接面（运行语义要求保留标签本身），不属于「内联脚本文本」，予以扣除。
  const scriptTags = (main.match(/<script>/g) || []).length;
  const consumes = (main.match(/<script>` \+ [A-Z0-9_]+_PAGE_SCRIPT \+ `/g) || []).length;
  const S3 = Math.max(0, scriptTags - consumes);
  // S4 已单源化的 PAGE_SCRIPT 常量（逐个 settings-pages 文件扫 export const）
  const pageFiles = listFiles(PAGES_DIR);
  let S4 = 0;
  const pageConsts = [];
  for (const f of pageFiles) {
    const t = stripComments(readFileSync(f, 'utf8'));
    const m = t.match(/export\s+const\s+([A-Z0-9_]*PAGE_SCRIPT[A-Z0-9_]*)\s*=/g) || [];
    for (const hit of m) pageConsts.push({ file: relative(ROOT, f), name: hit.match(/const\s+([A-Z0-9_]+)/)[1] });
    S4 += m.length;
  }
  // S5 设置簇独立文件数（主文件 + 副作用模块 + two-pane + settings-pages/）
  const cluster = listFiles(APPS).filter((f) => /(^|\/)settings[^/]*\.(js|mjs|css)$/.test(f));
  cluster.push(...pageFiles);
  const S5 = new Set(cluster).size;
  // S6 全簇自造样式残留：渐变 / 裸值阴影 / 非真值贝塞尔。令牌 fallback 色值不算自造（见 BOUNDARY.md §4）
  // P4′：P2′ 把内联脚本搬进 settings-pages/ 真身后，样式残留也随文本迁移；
  // 判据必须全量 readdir 覆盖整簇，只扫两个文件会漏（实测漏 1 渐变 +4 裸阴影 +1 裸曲线）。
  const clusterStyle = pageFiles.map((f) => stripComments(readFileSync(f, 'utf8'))).join('\n');
  const styleText = main + '\n' + clusterStyle + '\n' + cssRaw;
  const gradients = (styleText.match(/linear-gradient\s*\(|radial-gradient\s*\(/g) || []).length;
  // 裸值阴影才计残留：显式 `box-shadow: none` 是退役纪律声明，`var(--md-shadow-*)`
  // 是统一层令牌消费，二者都不是「自造样式」（P4′ 判据精确化，目标仍 0）。
  const shadowDecls = [...styleText.matchAll(/box-shadow\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
  const shadows = shadowDecls.filter((v) => v !== 'none' && !/^var\(--md-/.test(v)).length;
  const beziers = (styleText.match(/cubic-bezier\s*\([^)]*\)/g) || []);
  const TRUTH_EASING = /cubic-bezier\(\s*0?\.05\s*,\s*0?\.7\s*,\s*0?\.1\s*,\s*1\s*\)/;
  const strayBeziers = beziers.filter((b) => !TRUTH_EASING.test(b)).length;
  const S6 = gradients + shadows + strayBeziers;

  const values = { S1, S2, S3, S4, S5, S6 };
  const breakdown = {
    gradients, shadows, strayBeziers,
    pageFiles: pageFiles.length,
    pageConsts,
    clusterFiles: [...new Set(cluster)].map((f) => relative(ROOT, f)).sort(),
  };
  return { values, breakdown };
}

/** 各维状态；target=null 时由基线闸守护单调性，状态记「单调守护」 */
export function statusOf(key, value, baseline) {
  const { direction, target } = STRUCTURE_META[key];
  if (target === null) return '单调守护';
  const reached = direction === 'down' ? value <= target : value >= target;
  return reached ? '达标' : '收敛中';
}

export function buildReport() {
  const { values, breakdown } = measure();
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null;
  const dimensions = STRUCTURE_KEYS.map((key) => ({
    key,
    ...STRUCTURE_META[key],
    value: values[key],
    status: statusOf(key, values[key], baseline),
    baseline: baseline?.values?.[key] ?? null,
  }));
  const report = {
    generator: 'scripts/gen-settings-structure.mjs',
    note: '设置结构收敛标尺（P1′）；与 A–I / V / D / K 各段并行独立，不改既有阈值。真源边界见 docs/reference/packages-apps-settings/BOUNDARY.md',
    discipline: '单真源禁手改；--check 逐字节对账；基线回退闸只许朝目标收敛',
    dimensions,
    breakdown,
    totals: { dimensions: dimensions.length, reached: dimensions.filter((d) => d.status === '达标').length },
  };
  return { report, values };
}

function renderMd(report) {
  const L = [];
  L.push('# 设置结构收敛验收（P1′）');
  L.push('');
  L.push('> 生成件，禁手改。再生：`node scripts/gen-settings-structure.mjs`；验收：`--check`。');
  L.push('> 真源边界：`docs/reference/packages-apps-settings/BOUNDARY.md`（无完整真源时只做等价搬迁）。');
  L.push('');
  L.push('| 键 | 维度 | 方向 | 目标 | 当前 | 基线 | 状态 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const d of report.dimensions) {
    L.push(`| ${d.key} | ${d.label} | ${d.direction === 'down' ? '越小越好' : '越大越好'} | ${d.target ?? '单调守护'} | ${d.value} | ${d.baseline ?? '—'} | ${d.status} |`);
  }
  L.push('');
  L.push(`达标 ${report.totals.reached} / ${report.totals.dimensions}；其余由基线回退闸守护，只许朝目标收敛。`);
  L.push('');
  L.push('## 自造样式残留拆解（S6）');
  L.push('');
  L.push(`- 全簇（settings.js + ${report.breakdown.pageFiles} 个 settings-pages 真身 + settings-two-pane.css）：渐变 ${report.breakdown.gradients} / 裸值阴影 ${report.breakdown.shadows} / 非真值贝塞尔 ${report.breakdown.strayBeziers}`);
  L.push('- `var(--md-*)` 的十六进制 fallback 不算自造色值；`cubic-bezier(0.05,0.7,0.1,1)` 为 AOSP17 emphasized decelerate 真值，不计残留。');
  L.push('- `box-shadow: none` 是显式退役声明、`var(--md-shadow-*)` 是统一层令牌消费，均不计裸值阴影。');
  L.push('- S2 的 `style=` 是页模板运行时 DOM 内容，等价搬迁边界下不改 DOM 契约，由基线闸防增不清零。');
  L.push('');
  L.push('## 已单源化 PAGE_SCRIPT 常量（S4）');
  L.push('');
  for (const c of report.breakdown.pageConsts) L.push(`- \`${c.name}\` ← \`${c.file}\``);
  L.push('');
  L.push('## 设置簇文件清单（S5）');
  L.push('');
  for (const f of report.breakdown.clusterFiles) L.push(`- \`${f}\``);
  L.push('');
  L.push('## 不列入判据的登记项');
  L.push('');
  L.push('- 控件实现线（P3′ 已裁决）：宿主 `md3-theme.css` 的 `.md3-switch`（JS 弹簧/星斑通道）与统一层 `_shared/m3e-controls.css` 的 `.m3e-switch`（单元素 CSS 通道）逐值同源，均为 AOSP17 官方 Check/X 勾叉款。保留 DOM 契约与 `m3-controls.js` 绑定，不做类名替换；逐值守恒由 `tests/settings-controls-verdict.test.js` 守护，裁决全文见 BOUNDARY §5。');
  L.push('- 页面结构、文案、顺序、id/data-* 契约：无完整 AOSP17 真源可依，本标尺不量。');
  return L.join('\n') + '\n';
}

const { report, values } = buildReport();
const jsonText = JSON.stringify(report, null, 2) + '\n';
const mdText = renderMd(report);

if (WRITE_BASELINE) {
  writeFileSync(BASELINE, JSON.stringify({
    note: '设置结构收敛开卡/更新基线；仅由 --write-baseline 显式写入，禁止手改',
    values,
    dimensions: Object.fromEntries(STRUCTURE_KEYS.map((k) => [k, STRUCTURE_META[k].direction])),
    boundary: 'docs/reference/packages-apps-settings/BOUNDARY.md',
  }, null, 2) + '\n');
  console.log('[settings-structure] 基线已写入（开卡/显式更新）');
} else if (CHECK) {
  const okJson = existsSync(OUT_JSON) && readFileSync(OUT_JSON, 'utf8') === jsonText;
  const okMd = existsSync(OUT_MD) && readFileSync(OUT_MD, 'utf8') === mdText;
  let regress = [];
  if (existsSync(BASELINE)) {
    const b = JSON.parse(readFileSync(BASELINE, 'utf8'));
    for (const k of STRUCTURE_KEYS) {
      const dir = b.dimensions?.[k] ?? STRUCTURE_META[k].direction;
      const was = b.values?.[k];
      if (was == null) continue;
      const bad = dir === 'down' ? values[k] > was : values[k] < was;
      if (bad) regress.push(`${k}: ${was} → ${values[k]}（${dir} 方向回退）`);
    }
  }
  const ok = okJson && okMd && regress.length === 0;
  if (!okJson) console.log('[settings-structure] ERROR: JSON 生成件与重新生成不一致（先 node scripts/gen-settings-structure.mjs 再生并入库）');
  if (!okMd) console.log('[settings-structure] ERROR: MD 生成件与重新生成不一致（先 node scripts/gen-settings-structure.mjs 再生并入库）');
  for (const r of regress) console.log(`[settings-structure] ERROR: 基线回退 ${r}`);
  if (ok) console.log(`[settings-structure] 通过：生成件逐字节一致；6 维基线无回退`);
  process.exit(ok ? 0 : 1);
} else if (JSON_MODE) {
  console.log(JSON.stringify(report));
} else {
  writeFileSync(OUT_JSON, jsonText);
  writeFileSync(OUT_MD, mdText);
  console.log(`[settings-structure] 生成完成：${STRUCTURE_KEYS.length} 维 / 达标 ${report.totals.reached} / S1=${values.S1} S2=${values.S2} S3=${values.S3} S4=${values.S4} S5=${values.S5} S6=${values.S6}`);
}
