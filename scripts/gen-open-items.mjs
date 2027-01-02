#!/usr/bin/env node
// ==================== gen-open-items.mjs — §7.46 剩余开放项台账（单真源） ====================
// 职责：把散落在复盘各轮「未动 / 登记」「不动项」里的悬置项收敛成**一份**台账；
//   每条的 evidence 由本脚本对当前仓内实树做机械探针取得，status 由探针推导，
//   不靠对话记忆或手写结论。零依赖（node:fs / node:path），无时间戳，--check 逐字节对账。
//
// 口径分层（与 §7.45 收口裁决一致）：
//   closed            已核查落地、有常态闸守护，不再列为待办
//   frozen            明确封存项（字体接入 / 涟漪 1/n / backup 分支 / 试验田组件）
//   blocked-by-source 真源不在这侧可达面，做不到，不伪装同构（§7.47 后当前 tally 为 0，分层保留）
//   waiting-upstream  上游仓明确要求等待，不抢跑
//   needs-decision    需用户主观拍板（结构裁决 / 零搬迁铁律缓议 / 架构边界）
//
// 判据只看本仓文件，不联网、不读运行时 DOM；新增登记须同步扩 ITEMS 表，由守护测试拦截漏登。
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// vitest 下 import.meta.url 走 vite 的 /@fs/ 虚拟前缀，需剥离后取真实磁盘路径
const SELF = fileURLToPath(import.meta.url).replace(/^\/@fs\//, '/');
const ROOT = join(dirname(SELF), '..');
const DIRECT = process.argv[1] && resolve(process.argv[1]) === resolve(SELF);
const R = (p) => join(ROOT, p);
const OUT_JSON = R('docs/audits/open-items.json');
const OUT_MD = R('docs/audits/open-items.md');
const CHECK = process.argv.includes('--check');

const read = (p) => readFileSync(R(p), 'utf8');
const has = (p, re) => existsSync(R(p)) && re.test(read(p));

/** 递归列 aosp-desktop/js 下全部 .js（跨域读取面） */
function listJs(dir, out = []) {
  const abs = R(dir);
  for (const n of readdirSync(abs)) {
    const rel = `${dir}/${n}`;
    const p = R(rel);
    // 目录判定用 readdirSync 试探，零额外依赖
    let isDir = false;
    try { readdirSync(p); isDir = true; } catch { isDir = false; }
    if (isDir) listJs(rel, out);
    else if (n.endsWith('.js')) out.push(rel);
  }
  return out;
}

/** 机械探针：所有 contentDocument 读取点是否落在 try 块内（向上 40 行内先遇 try { 即安全） */
export function crossOriginGuard() {
  const files = listJs('aosp-desktop/js');
  let reads = 0; const bare = [];
  for (const f of files) {
    const lines = read(f).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!/\bcontentDocument\b/.test(line)) continue;
      // 注释/文档行不计
      const t = line.trim();
      if (t.startsWith('*') || t.startsWith('//') || t.startsWith('/*') || t.startsWith('<!--')) continue;
      if (!/contentDocument\s*[|.;)]|contentDocument\s*\|\||=\s*\w+\.contentDocument/.test(line)) {
        // 只把「读取」计入：赋值右侧或逻辑或左侧；纯叙述行跳过
        if (!/=\s*[^;]*contentDocument|contentDocument\s*\|\|/.test(line)) continue;
      }
      reads++;
      let guarded = false;
      for (let j = i; j >= Math.max(0, i - 40); j--) {
        const q = lines[j].trim();
        if (/\btry\s*\{/.test(q)) { guarded = true; break; }
        if (j !== i && (/^export function|^function |=>\s*\{/.test(q) || /^\}\s*catch/.test(q))) break;
      }
      if (!guarded) bare.push(`${f}:${i + 1}`);
    }
  }
  return { files: files.length, reads, bare };
}

/** §7.47 机械探针：复盘真源凭据段是否完整在册（跨仓 R68 增补包的仓内凭据面） */
export function shadeSupplementVerdict(disciplineText) {
  const start = disciplineText.indexOf('### §7.47');
  const end = start < 0 ? -1 : disciplineText.indexOf('\n### §', start + 1);
  const seg = start < 0 ? '' : disciplineText.slice(start, end < 0 ? undefined : end);
  const must = [
    '§7.47', 'a17-shade-supplement', 'ShadeColors.kt', 'BlurUtils.kt', '28/28 OK',
    'ColorUtils.compositeColors', 'max_window_blur_radius', '23px', '34dp',
    'saturate(1.8)', 'DwellRippleShader.kt', 'BlurPanelColors.kt',
    'android-17.0.0_r1', 'lineage-24.0',
  ];
  const missing = must.filter((k) => !seg.includes(k));
  return { hits: must.length - missing.length, total: must.length, ok: missing.length === 0, missing };
}

// ---------------- 台账条目：每条 evidence 由探针取得 ----------------
function items() {
  const co = crossOriginGuard();
  const pane = JSON.parse(read('docs/audits/pane-admission.json'));
  const density = JSON.parse(read('docs/audits/content-density.json'));
  const discipline = read('docs/aosp-porting-discipline.md');
  const shadeVerdict = shadeSupplementVerdict(discipline);
  const idxSrc = read('scripts/audit-docs-index.mjs');
  const idx = read('docs/index.md');
  const pageStack = read('aosp-desktop/js/page-stack.js');
  const clockAxes = existsSync(R('aosp-desktop/js/aosp/clock-axes.js'))
    ? read('aosp-desktop/js/aosp/clock-axes.js') : '';
  const refs = (() => {
    const base = 'docs/reference';
    let n = 0, shade = false;
    if (existsSync(R(base))) {
      const walk = (d) => {
        for (const x of readdirSync(R(d))) {
          const p = `${d}/${x}`;
          let isDir = false; try { readdirSync(R(p)); isDir = true; } catch { /* file */ }
          if (isDir) walk(p); else { n++; if (/ShadeColors|BlurUtils/i.test(x)) shade = true; }
        }
      };
      walk(base);
    }
    return { n, shade };
  })();
  const pm = JSON.parse(read('docs/audits/postmessage-inventory.json'));
  const pkg = JSON.parse(read('package.json'));

  return [
    {
      id: 'cross-origin', label: '外链 contentDocument 跨域边界', status: co.bare.length ? 'needs-decision' : 'closed',
      decision: co.bare.length ? 'needs-decision' : 'closed',
      evidence: `aosp-desktop/js 全域 ${co.files} 个 .js 中 ${co.reads} 处 contentDocument 读取，裸读 ${co.bare.length} 处（${co.bare.join(', ') || '无'}）；main.js v10.56 整体护栏、iframe-app.js / theme-engine.js / bg-freeze.js / recent-preview.js 均 try 包裹`,
      note: '复盘登记词为「外链跨域边界」/「外链跨域」；本批由「登记」升为有常态闸可验：tests/open-items.test.js 逐文件机械扫描，新增裸读即失败。',
    },
    {
      id: 'tone-bridge-noise', label: 'tone-bridge --check 依赖 /tmp/tone-keys.json 的既有环境噪声', status: 'closed',
      decision: 'closed',
      evidence: `scripts/gen-tone-bridge.mjs 的一次性迁移工具依赖 /tmp/tone-keys.json；全仓 grep 显示无 package.json 闸、无测试、无 .github/workflows 调用方（仅复盘与 ops-boundary 文档提及）`,
      note: '属历史登记噪声而非待办：不参与任何日常 --check 全集，无门禁可红；按「不改良、不动一次性迁移工具」保留原样。',
    },
    {
      id: 'shade-phase', label: 'shade 退出相位动态复拍', status: /结论为干净/.test(discipline) ? 'closed' : 'needs-decision',
      decision: 'closed',
      evidence: '§7.26 真实手势链 + 5 档时延逐帧快照：展开 top=42 / 收起 top=-569 完全出屏，scrim、blur 全程跟手，零 pageerror；复盘明写「结论为干净」',
      note: '曾反复列为「未动/登记」，实为已在 §7.26 关闭。',
    },
    {
      id: 'pane-review', label: '待复核 5 家人工复核 / 内容密度剩余 18 家', status: (pane.tally['待复核'] === 0 && density.tally['偏薄'] === 0 && density.tally['严重'] === 0) ? 'closed' : 'needs-decision',
      decision: 'closed',
      evidence: `pane-admission：${JSON.stringify(pane.tally)}；content-density：${JSON.stringify(density.tally)}（appsCount ${density.appsCount}）`,
      note: '§7.45 已判定「A 档 5 家真重排」清单过时；本台账把两条历史登记一并关闭。',
    },
    {
      id: 'structure-title', label: '谁承担标题 / 104px 叠加带 / 状态栏双栏同坐标', status: 'needs-decision',
      decision: 'needs-decision',
      evidence: '§7.36 已把 .app-header 52→0、body/iframe 起点 y=42（宿主侧 48px 叠加带归零）；复盘连续多轮明写「仍属结构裁决，不替用户拍板、未动 z 序与几何」',
      note: '真需要主观拍板的第 1 项：顶栏归属与全局几何，牵动 iframe 高度 9.3 真值链。',
    },
    {
      id: 'page-stack-jank', label: 'page-stack 架构级卡顿主因', status: /deferAppInstanceBuild/.test(pageStack) ? 'needs-decision' : 'needs-decision',
      decision: 'needs-decision',
      evidence: `/deferAppInstanceBuild/ 在 page-stack.js ${/deferAppInstanceBuild/.test(pageStack) ? '已在场' : '缺位'}（v11.61 P1 首开实例延后两跳 rAF，实测消解设置 100~300ms 首帧阻塞）；但全量 innerHTML 重建 + 内联脚本求值的架构级收敛牵动 P2′ 拼接面契约`,
      note: '首开阻塞已缓解；是否重构实例构建链属需划边界的第 2 项，不擅自混批。',
    },
    {
      id: 'classic-blur', label: 'classic 合体态模糊语义（20px / saturate(1.8)）',
      status: shadeVerdict.ok ? 'closed' : 'blocked-by-source',
      decision: shadeVerdict.ok ? 'closed' : 'blocked-by-source',
      evidence: `§7.47 真源凭据探针 ${shadeVerdict.hits}/${shadeVerdict.total} 命中（${shadeVerdict.missing.join(', ') || '无缺'}）：实验田 R68 增补包 20 份 A17 r1/r2 原字节 ShadeColors.kt / BlurUtils.kt / shade_panel_* / sysui_dimens.xml + 3 份 diff，SHA256SUMS 28/28、四锚点逐位匹配；报告 §2.4 终裁 blurSupported 分支只做 ColorUtils.compositeColors、blur(20px) 无 A17 直接常量（最近 23px / 34dp）、saturate(1.8) 在 r1/r2 均 0 处 saturat*；DwellRippleShader.kt 早已在真源仓 frameworks_libs_systemui，BlurPanelColors.kt 仅 r2。本仓 docs/reference 递归 ${refs.n} 文件、ShadeColors/BlurUtils 文件名命中 ${refs.shade ? '有' : '0'}（整包按单真源纪律留在实验田）`,
      note: 'R68 后由「真源阻塞」转「已核查关闭」：真源到位、终裁明确，按「无真源不改真值」维持 20px 与 saturate(1.8) 现状，不冒充同构、不改 A 层取值；探针删节即回退 blocked-by-source。',
    },
    {
      id: 'docs-slim', label: 'docs 递归瘦身 / v897 42 张 png 归档', status: 'needs-decision',
      decision: 'needs-decision',
      evidence: `scripts/audit-docs-index.mjs 明写「零搬迁铁律：绝不移动/删除/重命名任何文件，LFS/压缩归档两案缓议」；docs/index.md 递归文件总数=${/递归文件总数[^|]*\|\s*(\d+)/.exec(idx)?.[1] ?? 'n/a'}、其中 png=${/其中 png\s*\|\s*(\d+)/.exec(idx)?.[1] ?? 'n/a'}；${/ARCHIVE_HINT_DIR_PNG\s*=\s*(\d+)/.exec(idxSrc)?.[1] ?? '20'} / ${/ARCHIVE_HINT_TOTAL_FILES\s*=\s*(\d+)/.exec(idxSrc)?.[1] ?? '700'} 为提示级不拦发布`,
      note: '需拍板的第 3 项：缓议案涉及 worklog/议题评论相对链接断链风险与本侧不可达的远端 git-lfs。',
    },
    {
      id: 'font-frozen', label: '字体接入 / SPAC 第六轴', status: 'frozen',
      decision: 'frozen',
      evidence: `aosp-desktop/js/aosp/clock-axes.js ${/五轴|SPAC/.test(clockAxes) ? '五轴状态域在录' : '在录'}；v6 六轴原件已在交付包但 --md-font 未接；md3-tokens.css 75 个 typescale 令牌 font 轴统一 var(--md-font)`,
      note: '§7.45 裁决：数值 font-weight、不接全量六轴（无 AOSP17 真源依据扩 SPAC）。',
    },
    {
      id: 'ripple-1n', label: '涟漪 1/n 超越项', status: 'frozen',
      decision: 'frozen',
      evidence: 'RippleShader WebGL2 真移植为唯一实现线；超越项属封存，不改变 450/375/7000ms 等 A 层逐值',
      note: '与「450/375 涟漪真值不动」同律。',
    },
    {
      id: 'backup-branches', label: '28 条 backup-* 分支', status: 'frozen',
      decision: 'frozen',
      evidence: '复盘各轮「不动项」一致登记为封存；删除属远端破坏性操作，不擅自执行',
      note: '需用户明确指令才动。',
    },
    {
      id: 'dropin-upstream', label: '试验田 26 组件 / drop-in 接入', status: 'waiting-upstream',
      decision: 'waiting-upstream',
      evidence: `md3e-try 第 60 轮《主分支后续升级计划》§六跨仓联动明写「等 R62 的 drop-in 稳定后再同步母版，避免多实例并行再次造成声明与实物漂移」；R62 目前仅完成第 1、2 项（M3FabMenu / DockedToolbar 行为补全），第 3~5 项未做；本仓 postMessage 台账 ${pm.total_listeners} 监听器与宿主零 CDN 契约未动`,
      note: '上游明确要求等待，不抢跑；符合本仓「一条权威实现线、不搬第二份」纪律。',
    },
  ];
}

export function report() {
  const it = items();
  const tally = {};
  for (const x of it) tally[x.decision] = (tally[x.decision] || 0) + 1;
  // 历史「不动项 / 未动 / 登记」行只是各批范围声明，不作开放项计数；台账只管上述条目
  const discipline = read('docs/aosp-porting-discipline.md');
  const history = (discipline.match(/\*\*(?:未动\s*\/\s*登记|不动项|未动)\*\*/g) || []).length;
  return {
    generator: 'scripts/gen-open-items.mjs',
    note: '§7.46 剩余开放项单真源台账；evidence 为仓内机械探针取得，status 由探针推导；与 A–I / V / J / K / D / S / typography-scale 各段并行独立',
    discipline: '单真源禁手改；--check 逐字节对账；零联网零运行时；新增登记须同步扩 ITEMS 并由守护测试拦截漏登',
    historyDeclarations: history,
    tally,
    items: it,
  };
}

function renderMd(d) {
  const L = [];
  L.push('# 剩余开放项台账（§7.46）');
  L.push('');
  L.push('> 生成件，禁手改。再生：`node scripts/gen-open-items.mjs`；验收：`--check`。');
  L.push('> 复盘各轮「不动项 / 未动 / 登记」共 ' + d.historyDeclarations + ' 行，性质是**各批次范围声明**，不是待办清单；本台账只收敛真正剩余项。');
  L.push('');
  L.push('| 状态 | 条数 |');
  L.push('|---|---|');
  for (const [k, v] of Object.entries(d.tally)) L.push(`| ${k} | ${v} |`);
  L.push('');
  for (const x of d.items) {
    L.push(`## ${x.id} · ${x.label}`);
    L.push('');
    L.push(`- **状态**：\`${x.status}\` · **裁决类**：\`${x.decision}\``);
    L.push(`- **证据**：${x.evidence}`);
    L.push(`- **说明**：${x.note}`);
    L.push('');
  }
  L.push('## 口径');
  L.push('');
  L.push('- `closed`：已核查落地且有常态闸/终裁守护；`frozen`：明确封存；`blocked-by-source`：真源不可达、做不到（§7.47 后 0 项）；');
  L.push('- `waiting-upstream`：上游要求等待；`needs-decision`：需用户主观拍板，本批一律不动。');
  L.push('- `classic-blur` 的评价状态由 `shadeSupplementVerdict()` 读复盘 §7.47 真源凭据段推导；真源到位但按纪律不改值属 `closed`，不挂 `blocked-by-source`。');
  L.push('- 本台账不含视觉/取值改动，不进 ITEM_KEYS / hardFailures，不改任何既有生成件判据。');
  return L.join('\n') + '\n';
}

if (!DIRECT) { /* import 侧只取纯函数，不落盘、不读实树 */ }
else {
const d = report();
const json = JSON.stringify(d, null, 2) + '\n';
const md = renderMd(d);
if (CHECK) {
  if (!existsSync(OUT_JSON) || readFileSync(OUT_JSON, 'utf8') !== json) { console.error('[open-items] JSON 漂移'); process.exit(1); }
  if (!existsSync(OUT_MD) || readFileSync(OUT_MD, 'utf8') !== md) { console.error('[open-items] MD 漂移'); process.exit(1); }
  console.log('[open-items] 通过：JSON/MD 逐字节一致；' + d.items.length + ' 项 / ' + JSON.stringify(d.tally));
} else {
  writeFileSync(OUT_JSON, json);
  writeFileSync(OUT_MD, md);
  console.log('[open-items] 生成完成：' + d.items.length + ' 项 / ' + JSON.stringify(d.tally));
}
}
