// ==================== open-items.test.js — §7.46 剩余开放项台账 + 跨域护栏常态闸 ====================
// A 生成器结构锚 / B 台账自洽 / C 跨域护栏机械扫描 / D 历史登记覆盖性 / E --check 与 package 闸
// 本测试不写死开卡水位，计数一律由生成件与源码实树动态取（动态算术锚范式）。
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { crossOriginGuard, shadeSupplementVerdict } from '../scripts/gen-open-items.mjs';

const ROOT = join(import.meta.dirname, '..');
const GEN = join(ROOT, 'scripts/gen-open-items.mjs');
const JSON_PATH = join(ROOT, 'docs/audits/open-items.json');
const MD_PATH = join(ROOT, 'docs/audits/open-items.md');
const gen = readFileSync(GEN, 'utf8');
const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
const discipline = readFileSync(join(ROOT, 'docs/aosp-porting-discipline.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

describe('§7.46 · A 生成器单真源结构锚', () => {
  it('声明 --check 逐字节对账、零联网、报告级并行段', () => {
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
    expect(gen).toContain('不联网');
    expect(gen).toContain('不进 ITEM_KEYS');
  });
  it('状态分层五类齐全，且 evidence 由探针函数取得而非手写常量', () => {
    expect(gen).toContain('crossOriginGuard()');
    for (const k of ['closed', 'frozen', 'blocked-by-source', 'waiting-upstream', 'needs-decision']) {
      expect(gen).toContain(k);
    }
  });
});

describe('§7.46 · B 台账自洽', () => {
  it('JSON/MD 在场且 --check 实跑 rc=0', () => {
    expect(existsSync(JSON_PATH)).toBe(true);
    expect(existsSync(MD_PATH)).toBe(true);
    execSync('node scripts/gen-open-items.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  });
  it('每项字段齐全、status 与 decision 一致、tally 由条目实算', () => {
    for (const x of data.items) {
      expect(x.id).toBeTruthy();
      expect(x.label).toBeTruthy();
      expect(x.evidence.length).toBeGreaterThan(20);
      expect(x.note.length).toBeGreaterThanOrEqual(10);
      expect(x.status).toBe(x.decision);
      expect(['closed', 'frozen', 'blocked-by-source', 'waiting-upstream', 'needs-decision']).toContain(x.decision);
    }
    const tally = {};
    for (const x of data.items) tally[x.decision] = (tally[x.decision] || 0) + 1;
    expect(data.tally).toEqual(tally);
    expect(Object.values(tally).reduce((a, b) => a + b, 0)).toBe(data.items.length);
  });
  it('历史声明行数是复盘实扫值，且远大于开放项数（范围声明 ≠ 待办）', () => {
    const n = (discipline.match(/\*\*(?:未动\s*\/\s*登记|不动项|未动)\*\*/g) || []).length;
    expect(data.historyDeclarations).toBe(n);
    expect(data.historyDeclarations).toBeGreaterThan(data.items.length);
  });
  it('§7.47 真源凭据在册，classic-blur 由真源阻塞转关闭且不回退', () => {
    const v = shadeSupplementVerdict(discipline);
    expect(v.total).toBeGreaterThan(10);
    expect(v.ok).toBe(true);
    const item = data.items.find((x) => x.id === 'classic-blur');
    expect(item.decision).toBe('closed');
    expect(item.status).toBe('closed');
    expect(item.evidence).toContain(`${v.hits}/${v.total}`);
    // 负向钩子：凭据段缺失即回退 blocked-by-source
    const neg = shadeSupplementVerdict(discipline.replace(/### §7\.47[\s\S]*$/, ''));
    expect(neg.ok).toBe(false);
  });
});

describe('§7.46 · C 外链跨域护栏（常态闸）', () => {
  it('全库 contentDocument 读取点零裸读；探针与生成件证据一致', () => {
    const r = crossOriginGuard();
    expect(r.files).toBeGreaterThan(50);
    expect(r.reads).toBeGreaterThan(0);
    expect(r.bare).toEqual([]);
    const item = data.items.find((x) => x.id === 'cross-origin');
    expect(item.decision).toBe('closed');
    expect(item.evidence).toContain(`${r.reads} 处 contentDocument 读取`);
    expect(item.evidence).toContain('裸读 0 处');
  });
  it('main.js v10.56 整体护栏与三处 try 包裹在录', () => {
    const main = readFileSync(join(ROOT, 'aosp-desktop/js/main.js'), 'utf8');
    expect(main).toContain('v10.56 #183 二期：整体 try 护栏');
    for (const f of ['iframe-app.js', 'theme-engine.js', 'bg-freeze.js', 'recent-preview.js']) {
      expect(readFileSync(join(ROOT, 'aosp-desktop/js', f), 'utf8')).toContain('contentDocument');
      expect(readFileSync(join(ROOT, 'aosp-desktop/js', f), 'utf8')).toMatch(/try\s*\{[\s\S]{0,600}contentDocument/);
    }
  });
});

describe('§7.46 · D 最新登记覆盖性', () => {
  it('最新一轮「未动 / 登记」里的核心悬置词全部被台账收录', () => {
    const must = ['谁承担标题', '104px 叠加带', 'page-stack', 'classic 合体态模糊', '外链跨域', '字体接入', '涟漪', 'backup', '试验田 26 组件', 'tone-bridge', 'shade 退出相位', '待复核 5 家', '内容密度', 'docs 递归', 'SPAC'];
    const blob = data.items.map((x) => `${x.id} ${x.label} ${x.evidence} ${x.note}`).join('\n');
    const missing = must.filter((k) => !blob.includes(k));
    expect(missing, `台账漏登：${missing.join(' / ')}`).toEqual([]);
  });
  it('需拍板项恰为结构裁决 / page-stack 架构边界 / docs 缓议三条，其余不冒充待办', () => {
    const nd = data.items.filter((x) => x.decision === 'needs-decision').map((x) => x.id);
    expect(nd.sort()).toEqual(['docs-slim', 'page-stack-jank', 'structure-title']);
  });
});

describe('§7.46 · E package 挂闸', () => {
  it('check:open-items 指向生成器 --check', () => {
    expect(pkg.scripts['check:open-items']).toBe('node scripts/gen-open-items.mjs --check');
  });
});
