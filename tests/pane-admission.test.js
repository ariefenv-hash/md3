// ==================== pane-admission.test.js — L0 分栏准入标尺守护 ====================
// A 生成器结构锚 / B 生成件 --check 实跑 / C 分档关键应用对账 / D 基线回退闸负向钩子 / E package 闸
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
const ROOT = join(import.meta.dirname, '..');
const GEN = join(ROOT, 'scripts/gen-pane-admission.mjs');
const JSON_PATH = join(ROOT, 'docs/audits/pane-admission.json');
const MD_PATH = join(ROOT, 'docs/audits/pane-admission.md');
const BASELINE = join(ROOT, 'docs/audits/pane-admission-baseline.json');
const gen = readFileSync(GEN, 'utf8');
const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
const tier = (id) => data.apps.find((a) => a.id === id)?.tier;

describe('L0 · A 生成器单真源结构锚', () => {
  it('声明 --check 逐字节对账与基线回退闸、报告级并行段', () => {
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
    expect(gen).toContain('基线回退');
    expect(gen).toContain('不进 ITEM_KEYS');
  });
  it('P1/P2/P3 判据与 760px 断点口径在场', () => {
    expect(gen).toContain('760px');
    expect(gen).toContain('grid-template-areas');
    expect(gen).toContain('topTracks');
    expect(gen).toContain('不读取运行时 DOM');
    expect(gen).toContain('childBlockRules');   // (e) 子块选择器规则
    expect(gen).toContain('collectionEvidence'); // (f) 内容集合语义容器 + gap
    expect(gen).toContain('§7.27');
  });
});

describe('L0 · B 生成件对账', () => {
  it('JSON/MD/基线在场且 --check 实跑 rc=0', () => {
    expect(existsSync(JSON_PATH)).toBe(true);
    expect(existsSync(MD_PATH)).toBe(true);
    expect(existsSync(BASELINE)).toBe(true);
    execSync('node scripts/gen-pane-admission.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  });
  it('36 应用全覆盖，档位总计自洽', () => {
    expect(data.appsCount).toBe(36);
    expect(data.apps).toHaveLength(36);
    expect(Object.values(data.tally).reduce((a, b) => a + b, 0)).toBe(36);
    expect(new Set(data.apps.map((a) => a.id)).size).toBe(36);
  });
});

describe('L0 · C 关键应用分档', () => {
  it('实体双栏判成立（含 areas 同构与顶栏跨列不误伤）', () => {
    for (const id of ['calculator', 'contacts', 'weather', 'driving', 'stt', 'radio']) expect(tier(id)).toBe('成立');
  });
  it('§7.27 复核：双实体块与内容网格由 (e)(f) 证据归成立', () => {
    for (const id of ['reaction', 'stocks']) expect(tier(id)).toBe('成立');
  });
  it('§7.27 复核：3 家真凑数撤假双列后归单列声明（与 §7.25 电话/信息同律）', () => {
    for (const id of ['calendar', 'reminders', 'safari', 'phone', 'messages']) expect(tier(id)).toBe('单列声明');
  });
  it('人工复核后待复核档清零', () => {
    expect(data.tally['待复核']).toBe(0);
  });
});

describe('L0 · D 基线回退闸负向钩子', () => {
  it('注入不成立项进基线后 --check 必须非零，恢复后通过', () => {
    const raw = readFileSync(BASELINE, 'utf8');
    try {
      const b = JSON.parse(raw);
      b.apps = [...b.apps, 'phone']; // phone 是单列声明，不该在成立基线里
      writeFileSync(BASELINE, JSON.stringify(b, null, 2) + '\n');
      let failed = false;
      try { execSync('node scripts/gen-pane-admission.mjs --check', { cwd: ROOT, stdio: 'pipe' }); }
      catch (e) { failed = true; }
      expect(failed).toBe(true);
    } finally { writeFileSync(BASELINE, raw); }
    execSync('node scripts/gen-pane-admission.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  });
});

describe('L0 · E package 挂闸', () => {
  it('check:pane-admission 指向生成器 --check', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['check:pane-admission']).toBe('node scripts/gen-pane-admission.mjs --check');
  });
});
