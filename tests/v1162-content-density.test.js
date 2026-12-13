// tests/v1162-content-density.test.js — P0 内容密度验收口径锚
//
// 覆盖面：
//   A 生成器结构锚：单真源禁手改 + 全量扫描 + 直接内容面纪律在头注立契
//   B 生成件对账：docs/audits/content-density.json/.md 存在且 --check 逐字节可重现
//   C 全量扫描一致性：生成件应用数恒等于 apps/ 实际目录数，零硬编码清单
//   D 纯函数判据：densityOf 六维正向/负向、分档阈值、启动壳禁令
//   E P1 主战场：后段单屏应用全部达标且零启动壳标记
//   F 基线回退闸：findRegressions 阳性/阴性，曾达标项掉线可检出
//   G 排版纪律：入口为文字按钮，资料层为紧凑文字分段条，主容器零改动
//
// 车道边界：本卷只锚 P0 口径与 P1 交付面，不改质量评分卡 A–I / 视觉 V / J / K 阈值。

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  densityOf, findRegressions, listApps, build, DENSITY_KEYS, TIER,
} from '../scripts/gen-content-density.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const J = join(ROOT, 'docs/audits/content-density.json');
const M = join(ROOT, 'docs/audits/content-density.md');
const SRC = join(ROOT, 'scripts/gen-content-density.mjs');
const BASE = join(ROOT, 'scripts/content-density-baseline.json');
const APPS = join(ROOT, 'aosp-desktop/apps');

const P1 = ['reaction', 'word', 'midi-player', 'stt', 'radio', 'typing',
  'markdown', 'chess', 'ocr', 'driving', 'terminal', 'code-editor'];

const GOOD = `
<div class="cd-nav" data-cd-nav role="tablist">
<button data-cd-tab="A">甲</button><button data-cd-tab="B">乙</button></div>
<div data-cd-pane="A"><div data-cd-stat>汇总</div><div data-cd-list>
<div data-cd-entry>一</div><div data-cd-entry>二</div><div data-cd-entry>三</div>
<div data-cd-entry>四</div><div data-cd-entry>五</div><div data-cd-entry>六</div>
</div><div data-cd-detail>说明</div><div class="empty-state">暂无内容</div></div>
<div data-cd-pane="B" class="cd-hide"><div><button>操作</button><a>链接</a></div></div>
`;

describe('v1162 · A 生成器结构锚', () => {
  it('头注立契单真源、全量扫描、直接内容面与排版旁证', () => {
    expect(existsSync(SRC)).toBe(true);
    const head = readFileSync(SRC, 'utf8').slice(0, 3400);
    expect(head).toContain('P0');
    expect(head).toContain('单真源禁手改');
    expect(head).toContain('全量扫描');
    expect(head).toContain('直接内容面');
    expect(head).toContain('deskclock-9.3');
  });
});

describe('v1162 · B 生成件对账', () => {
  it('json / md 存在且 --check 逐字节可重现', () => {
    expect(existsSync(J)).toBe(true);
    expect(existsSync(M)).toBe(true);
    execSync('node scripts/gen-content-density.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  });
});

describe('v1162 · C 全量扫描一致性', () => {
  it('生成件应用数恒等于 apps/ 实际目录数', () => {
    const d = JSON.parse(readFileSync(J, 'utf8'));
    const dirs = readdirSync(APPS).filter((n) => statSync(join(APPS, n)).isDirectory() && n !== '_shared');
    expect(d.appsCount).toBe(dirs.length);
    expect(listApps().sort()).toEqual(dirs.sort());
    expect(d.apps.map((a) => a.id)).toEqual(listApps());
    expect(build().apps.length).toBe(dirs.length);
  });
});

describe('v1162 · D 纯函数判据', () => {
  it('六维齐备文本达标且无缺口', () => {
    const r = densityOf(GOOD);
    expect(r.checks.D1).toBe(true);
    expect(r.checks.D2).toBe(true);
    expect(r.checks.D3).toBe(true);
    expect(r.checks.D4).toBe(true);
    expect(r.checks.D5).toBe(true);
    expect(r.checks.D6).toBe(true);
    expect(r.score).toBe(DENSITY_KEYS.length);
    expect(r.tier).toBe(TIER.STANDARD);
    expect(r.failed).toEqual([]);
  });

  it('空文本落严重档，启动壳标记触发禁令', () => {
    expect(densityOf('').tier).toBe(TIER.SEVERE);
    expect(densityOf(GOOD + '<div class="app-launcher"></div>').checks.D6).toBe(false);
    expect(densityOf(GOOD + '<div data-cd-pane="C" hidden></div>').checks.D6).toBe(false);
  });

  it('注释命中不算证据面（与评分卡同纪律）', () => {
    const commented = '<!-- ' + GOOD + ' -->';
    expect(densityOf(commented).score).toBe(1);
    expect(densityOf(commented).checks.D6).toBe(true);
  });

  it('分档阈值边界：达标 / 偏薄 / 严重', () => {
    expect(densityOf(GOOD).tier).toBe(TIER.STANDARD);
    const partial = densityOf('<div data-cd-pane="A"></div><div data-cd-pane="B"></div><div data-cd-nav><button data-cd-tab="A"></button><button data-cd-tab="B"></button></div>');
    expect(partial.tier).toBe(TIER.THIN);
    expect(densityOf('<div class="empty-state">暂无内容</div>').tier).toBe(TIER.SEVERE);
  });
});

describe('v1162 · E P1 主战场', () => {
  const d = JSON.parse(readFileSync(J, 'utf8'));
  const byId = Object.fromEntries(d.apps.map((a) => [a.id, a]));

  it('后段单屏应用全部达标（开卡水位为零达标）', () => {
    for (const id of P1) {
      expect(byId[id], id).toBeTruthy();
      expect(byId[id].tier, id).toBe(TIER.STANDARD);
      expect(byId[id].failed, id).toEqual([]);
    }
  });

  it('生成件达标数与分档汇总自洽，零启动壳', () => {
    expect(d.tally[TIER.STANDARD]).toBeGreaterThanOrEqual(P1.length);
    expect(d.tally[TIER.STANDARD] + d.tally[TIER.THIN] + d.tally[TIER.SEVERE]).toBe(d.appsCount);
    for (const a of d.apps) expect(a.checks.D6, a.id).toBe(true);
  });

  it('每个交付应用的静态内容条目、承载点、导航与内容面真实在盘', () => {
    for (const id of P1) {
      const html = readFileSync(join(APPS, id, 'index.html'), 'utf8');
      expect(html, id).toContain('data-cd-layer');
      expect(html, id).toContain('data-cd-nav');
      expect(html, id).toContain('data-cd-open');
      expect(html, id).toContain('data-cd-empty');
      expect((html.match(/data-cd-entry/g) || []).length, id).toBeGreaterThanOrEqual(6);
      expect((html.match(/data-cd-pane/g) || []).length, id).toBeGreaterThanOrEqual(2);
      expect(byId[id].detail.entries, id).toBeGreaterThanOrEqual(6);
      expect(byId[id].detail.carriers, id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('v1162 · F 基线回退闸', () => {
  it('曾达标项掉线可检出，新增项不算回退', () => {
    const apps = [{ id: 'x', passed: ['D1'] }, { id: 'y', passed: ['D4'] }];
    expect(findRegressions(apps, { x: ['D1', 'D4'] })).toEqual([{ id: 'x', key: 'D4' }]);
    expect(findRegressions(apps, { x: [], y: ['D4'] })).toEqual([]);
    expect(findRegressions(apps, {})).toEqual([]);
  });

  it('基线水位在盘且 --check 已实测零回退', () => {
    expect(existsSync(BASE)).toBe(true);
    const b = JSON.parse(readFileSync(BASE, 'utf8'));
    expect(Object.keys(b.apps).length).toBe(listApps().length);
    expect(findRegressions(build().apps, b.apps)).toEqual([]);
  });
});

describe('v1162 · G 排版纪律', () => {
  it('入口为文字按钮、资料层为紧凑文字分段条，无大图标首页', () => {
    for (const id of P1) {
      const html = readFileSync(join(APPS, id, 'index.html'), 'utf8');
      expect(html, id).not.toMatch(/class="[^"]*(?:app-launcher|icon-grid|launcher-grid|app-drawer)/);
      expect(html, id).not.toContain('data-cd-launcher');
      expect(html, id).toContain('role="tablist"');
      expect(html, id).toContain('>内容</button>');
      expect(html, id).toContain('class="cd-layer cd-hide"');
      expect(html, id).toContain('data-cd-close');
      expect(html, id).toContain('var(--md-surface-container-low)');
    }
  });

  it('内容层接线零 innerHTML、零新增定时器', () => {
    for (const id of P1) {
      const html = readFileSync(join(APPS, id, 'index.html'), 'utf8');
      const tail = html.slice(html.indexOf('<script data-cd="1">'));
      expect(tail, id).not.toContain('innerHTML');
      expect(tail, id).not.toMatch(/setTimeout|setInterval/);
      expect(tail, id).toContain('classList.remove');
    }
  });
});
