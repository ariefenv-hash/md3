// ==================== state-layer-v4-convergence.test.js — §7.30 V4 状态层收口守护 ====================
// 口径：#306 批 2 已建立 --md-state-hover/pressed 令牌与 color-mix 消费范式；
//       本卷锚定最后 5 处「裸亮度滤镜 + 立体投影」交互反馈收敛到既有真值，零新造样式。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, 'aosp-desktop/apps', p, 'index.html'), 'utf8');
const calendar = read('calendar'), safari = read('safari'), word = read('word');
const threes = read('threes'), archive = read('archive'), chess = read('chess');

describe('§7.30 · 裸亮度交互反馈归零', () => {
  it('calendar / safari / word 五处 filter:brightness 全部退役', () => {
    for (const [id, s] of [['calendar', calendar], ['safari', safari], ['word', word]]) {
      expect(s, id).not.toMatch(/filter:\s*brightness\(/);
    }
  });
  it('safari filled:hover 的裸投影与唯一消费的裸色 --shadow 一并退役', () => {
    expect(safari).not.toContain('0 1px 3px var(--shadow)');
    expect(safari).not.toContain('--shadow: rgba(0,0,0,0.15)');
    expect((safari.match(/var\(--shadow\)/g) || []).length).toBe(0);
  });
  it('语义性壁纸压暗（§7.28 已裁决保留）零误伤', () => {
    expect(threes).toContain('filter: brightness(0.92)');
  });
});

describe('§7.30 · V4 状态层令牌消费面在盘', () => {
  it('calendar 两处 hover 用 color-mix 混 --md-state-hover', () => {
    expect(calendar).toContain('.today-btn:hover { background: color-mix(in srgb, var(--md-primary-container) 92%, var(--md-state-hover, transparent)); }');
    // 特异性守住 today 底色，不再被 .date-cell:hover 的 surface-container-high 覆盖
    expect(calendar).toContain('.date-cell--today:hover { background: color-mix(in srgb, var(--md-primary) 92%, var(--md-state-hover, transparent)); }');
    expect(calendar).toContain('.date-cell:hover { background: var(--md-surface-container-high); }');
  });
  it('safari filled / tonal hover 同款；word 按压态仍由 V4 状态层单源承担', () => {
    expect(safari).toContain('.icon-btn.filled:hover { background: color-mix(in srgb, var(--md-primary) 92%, var(--md-state-hover, transparent)); }');
    expect(safari).toContain('.icon-btn.tonal:hover { background: color-mix(in srgb, var(--md-secondary-container) 92%, var(--md-state-hover, transparent)); }');
    expect(word).toContain('.wd-btn:active { background: var(--md-state-pressed, rgba(255,255,255,0.12)); }');
    expect(word).toContain('V4 状态层（#306 批 2）');
  });
  it('范式来源 archive / chess 阳性对照未漂移', () => {
    expect(archive).toContain('color-mix(in srgb, var(--accent) 88%, var(--md-state-hover, transparent))');
    expect(chess).toContain('color-mix(in srgb, var(--md-state-hover) 100%, var(--md-surface-container))');
  });
});

describe('§7.30 · 口径注释与令牌计数不回退', () => {
  it('4 个改动应用带 §7.30 收口注释', () => {
    for (const [id, s] of [['calendar', calendar], ['safari', safari], ['word', word], ['threes', threes]]) {
      // threes 未改动，不要求注释；其余三家必带
      if (id !== 'threes') expect(s, id).toContain('§7.30');
    }
  });
  it('V4 状态层令牌消费数不降（I / V4 断言面只增不减）', () => {
    for (const [id, s] of [['calendar', calendar], ['safari', safari], ['word', word]]) {
      expect((s.match(/var\(--md-state-/g) || []).length, id).toBeGreaterThanOrEqual(2);
    }
  });
});
