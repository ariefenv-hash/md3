// ==================== m3e-controls-aosp-verdict.test.js — 统一控件层真值收敛守护 ====================
// 来源：那一侧实例提交的审核补丁，按本仓裁决口径只采纳可证伪的几何与透明度偏差，
// 状态层修法改为纯 CSS 通道以保留既有单元素 DOM 契约。本件只钉守恒，不改运行代码。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LAYER = 'aosp-desktop/apps/_shared/m3e-controls.css';
const css = readFileSync(join(ROOT, LAYER), 'utf8');
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
const px = (k) => Number(css.match(new RegExp(`${k}: (\\d+)px`))[1]);
/** 合并同选择器的全部规则体（状态层与几何分块声明） */
const body = (sel) => [...rules.matchAll(new RegExp(`${sel}\\s*\\{([^}]*)\\}`, 'g'))]
  .map((m) => m[1]).join('\n');
const left = (sel) => Number(body(sel).match(/left:\s*(\d+)px/)[1]);

describe('FIX-01 开关两态球心守恒', () => {
  const border = px('--m3e-switch-border');
  const thumb = px('--m3e-switch-thumb');
  const icon = px('--m3e-switch-icon');
  const trackW = px('--m3e-switch-track-w');

  it('静息两态球心命中 travel 令牌、端隙对称、图标恒居球心', () => {
    const off = left('\\.m3e-switch::before'), on = left('\\.m3e-switch:checked::before');
    expect(border + off + thumb / 2).toBe(px('--m3e-switch-travel-min'));
    expect(border + on + thumb / 2).toBe(px('--m3e-switch-travel-max'));
    expect(trackW - (border + on + thumb)).toBe(border + off);
    expect(left('\\.m3e-switch:checked::after') - on).toBe((thumb - icon) / 2);
    expect(left('\\.m3e-switch::after') - off).toBe((thumb - icon) / 2);
  });

  it('按压态纯居中膨胀：球心不变、尺寸按令牌增长', () => {
    const on = left('\\.m3e-switch:checked::before');
    expect(body('\\.m3e-switch:active:not\\(:disabled\\)::before')).toContain('width: var(--m3e-switch-thumb-pressed)');
    const press = body('\\.m3e-switch:checked:active:not\\(:disabled\\)::before');
    const pressed = px('--m3e-switch-thumb-pressed');
    expect(border + Number(press.match(/left:\s*(\d+)px/)[1]) + pressed / 2).toBe(border + on + thumb / 2);
    expect(left('\\.m3e-switch:checked:active:not\\(:disabled\\)::after')).toBe(left('\\.m3e-switch:checked::after'));
  });
});

describe('FIX-02 状态层是随球心的圆形层，不是轨道胶囊', () => {
  it('开关轨道整条不再挂投影，投影只出现在球体伪元素规则上', () => {
    const blocks = [...rules.matchAll(/([^{}]+)\{([^}]*)\}/g)];
    const orbit = blocks.filter((b) => b[1].includes('.m3e-switch') && !b[1].includes('::') && /box-shadow\s*:/.test(b[2]));
    expect(orbit).toEqual([]);
    const shadows = blocks.filter((b) => b[1].includes('.m3e-switch') && /box-shadow\s*:/.test(b[2]));
    expect(shadows.length).toBeGreaterThan(0);
    for (const b of shadows) expect(b[1]).toContain('::before');
  });

  it('hover / pressed 两档透明度取统一层令牌，checked 态取主色', () => {
    const hover = body('\\.m3e-switch:hover:not\\(:disabled\\)::before');
    const pressed = body('\\.m3e-switch:active:not\\(:disabled\\)::before');
    expect(hover).toContain('var(--m3e-switch-halo-hover)');
    expect(pressed).toContain('var(--m3e-switch-halo-pressed)');
    expect(body('\\.m3e-switch:checked:hover:not\\(:disabled\\)::before')).toContain('var(--md-primary)');
    expect(body('\\.m3e-switch:checked:active:not\\(:disabled\\)::before')).toContain('var(--md-primary)');
    // 圆形层尺寸守恒：球体两侧扩散量加球径等于状态层，按压球同理
    const spread = (b) => Number(b.match(/box-shadow:\s*0 0 0 (\d+)px/)[1]);
    expect(px('--m3e-switch-thumb') + 2 * spread(hover)).toBe(px('--m3e-switch-state-layer'));
    expect(px('--m3e-switch-thumb-pressed') + 2 * spread(pressed)).toBe(px('--m3e-switch-state-layer'));
  });
});

describe('FIX-03 末端停止圆点定位守恒', () => {
  it('渐变圆心恒在画布中央，轨道位置按背景定位律推出末端', () => {
    const track = body('\\.mdslider::-webkit-slider-runnable-track');
    expect(track).toContain('at 50% 50%');
    expect(track).not.toContain('at calc(100% - var(--m3e-track-h) / 2)');
    expect(track).toContain('calc(100% - var(--m3e-track-h) / 2 + var(--m3e-slider-stop) / 2) 50%');
    expect(track).not.toMatch(/background-position:/);
    // bgLeft = (W - stop) - trackH/2 + stop/2；圆心 = bgLeft + stop/2 = W - trackH/2
    const bgLeftOffset = -px('--m3e-slider-track-xs') / 2 + px('--m3e-slider-stop') / 2 - px('--m3e-slider-stop');
    expect(bgLeftOffset + px('--m3e-slider-stop') / 2).toBe(-px('--m3e-slider-track-xs') / 2);
  });

  it('RTL 分支同律，圆心落在轨道起始端半径处', () => {
    const rtl = body('\\.mdslider\\[dir=.rtl.\\]::-webkit-slider-runnable-track');
    expect(rtl).toContain('at 50% 50%');
    expect(rtl).toContain('calc(var(--m3e-track-h) / 2 - var(--m3e-slider-stop) / 2) 50%');
  });
});

describe('FIX-04 交互间隙与禁用态双轨透明度', () => {
  it('手柄收紧时间隙同步收紧，仍无宽度过渡', () => {
    const act = body('\\.mdslider:active,\\s*\\.mdslider:focus-visible');
    expect(act).toContain('--m3e-half-gap: calc(var(--m3e-slider-handle-pressed) / 2 + var(--m3e-slider-gap))');
    expect(body('\\.mdslider')).toContain('--m3e-half-gap: calc(var(--m3e-slider-handle-w) / 2 + var(--m3e-slider-gap))');
    expect(rules).not.toMatch(/transition:[^;]*width/);
  });

  it('禁用态分离活跃轨与非活跃轨透明度，退役整元素 opacity 近似', () => {
    expect(body('\\.mdslider:disabled')).not.toMatch(/opacity/);
    const dis = body('\\.mdslider:disabled::-webkit-slider-runnable-track');
    expect(dis).toContain('var(--md-on-surface) 38%');
    expect(dis).toContain('var(--md-on-surface) 12%');
    expect(dis).toContain('at 50% 50%');
    expect(body('\\.mdslider:disabled::-moz-range-thumb')).toContain('38%');
  });
});
