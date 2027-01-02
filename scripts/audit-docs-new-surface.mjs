// audit-docs-new-surface.mjs — §7.49 用户裁决 3=C：docs「只减新增面，不改任何既有路径」机械契约
// 口径与 scripts/audit-docs-index.mjs 的文件枚举（.gitignore 排除）逐字同源，不另立一套。
//   · 基线内既有路径缺失 / 改名 → 硬 fail：零搬迁铁律（worklog 与议题评论相对链接不可断）
//   · 基线外新增文件 → 提示级（超 NEW_SURFACE_HINT 打印瘦身提示），恒不拦发布
//   · 本脚本绝不移动 / 删除 / 重命名 / 改写任何既有文件；--write 只写基线自身
// --write：把当前 docs 树（含基线自身）落为基线；--check：与基线比对（默认同 --check）。
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, sep } from 'node:path';

const ROOT = process.cwd();
const DOCS = join(ROOT, 'docs');
const BASELINE = join(DOCS, 'audits', 'docs-surface-baseline.json');
const BASELINE_REL = `audits${sep}docs-surface-baseline.json`;
const NEW_SURFACE_HINT = 12; // 单批新增面提示阈值（提示级，不拦发布）

function parseGitignore() {
  const ig = { dirs: new Set(), files: new Set() };
  const p = join(ROOT, '.gitignore');
  if (!existsSync(p)) return ig;
  for (const raw of readFileSync(p, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const mDir = line.match(/^docs\/([^/]+)\/$/);
    if (mDir) ig.dirs.add(mDir[1]);
    const mFile = line.match(/^docs\/(\S+[^/])$/);
    if (mFile) ig.files.add(mFile[1].split('/').join(sep));
  }
  return ig;
}

function walkFiles(rel = '', ig, out = []) {
  const abs = rel ? join(DOCS, rel) : DOCS;
  for (const name of readdirSync(abs)) {
    const relPath = rel ? `${rel}${sep}${name}` : name;
    if (ig.files.has(relPath)) continue;
    const absPath = join(DOCS, relPath);
    const st = statSync(absPath);
    if (st.isDirectory()) {
      if (!rel && ig.dirs.has(name)) continue;
      walkFiles(relPath, ig, out);
    } else out.push(relPath);
  }
  return out;
}

const files = walkFiles('', parseGitignore(), []).sort();
const mode = process.argv.includes('--write') ? 'write' : 'check';

if (mode === 'write') {
  if (!files.includes(BASELINE_REL)) files.push(BASELINE_REL);
  files.sort();
  writeFileSync(BASELINE, JSON.stringify({
    generator: 'scripts/audit-docs-new-surface.mjs --write',
    discipline: '既有路径零搬迁（缺失即硬 fail）；新增面只提示不拦；与 audit-docs-index 的 .gitignore 排除口径同源',
    count: files.length,
    files,
  }, null, 2) + '\n');
  console.log(`[docs-surface] 基线已写入 ${files.length} 项（含基线自身）`);
  process.exit(0);
}

if (!existsSync(BASELINE)) {
  console.error('[docs-surface] FAIL 基线缺失，需先跑 --write');
  process.exit(1);
}
const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
const baseSet = new Set(base.files);
const curSet = new Set(files);
const missing = base.files.filter((f) => !curSet.has(f));
const added = files.filter((f) => !baseSet.has(f));

console.log(`[docs-surface] 基线 ${base.count} 项 / 当前 ${files.length} 项 · 既有缺失 ${missing.length} · 新增面 ${added.length}`);
for (const f of missing) console.log(`  MISSING ${f}`);
for (const f of added) console.log(`  NEW ${f}`);
if (added.length > NEW_SURFACE_HINT) console.log(`[docs-surface] 提示：新增面 ${added.length} > ${NEW_SURFACE_HINT}（提示级，不拦发布，处置留 3=C 后续裁决）`);

if (missing.length) {
  console.error(`[docs-surface] FAIL 既有路径缺失 ${missing.length} 项 —— 违反「不改任何既有路径」契约（零搬迁铁律）`);
  process.exit(1);
}
console.log('[docs-surface] PASS 既有路径零搬迁；新增面仅提示');
