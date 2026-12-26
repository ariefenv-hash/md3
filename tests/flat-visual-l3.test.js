// ==================== flat-visual-l3.test.js — §7.28 L3 装饰性拟物层扁平化守护 ====================
// 口径：只清「通用装饰性拟物发光/亮度脉冲/白高光渐变/立体厚度阴影」，
//       不动 #181 ② 已豁免的棋子身份色板、可读性 scrim、网格线、mask 渐隐。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, 'aosp-desktop/apps', p, 'index.html'), 'utf8');
const flow11 = read('flow11'), threes = read('threes'), game2048 = read('game2048');
const music = read('music'), calculator = read('calculator');
const camera = read('camera'), dice = read('dice');

describe('§7.28 · 发光/亮度脉冲退役', () => {
  it('flow11 gemPulse 亮度脉冲与 bombFuse 红色 drop-shadow 归零', () => {
    expect(flow11).not.toContain('animation: gemPulse'); // 注释可提及，动画接线须退役
    expect(flow11).not.toContain('brightness(1.3)');
    expect(flow11).not.toContain('drop-shadow(0 0 6px #ef4444)');
  });
  it('threes 三处 brightness 脉冲与 0 4px 0 立体厚度层归零', () => {
    expect(threes).not.toContain('brightness(1.2)');
    expect(threes).not.toContain('brightness(1.3)');
    expect(threes).not.toContain('brightness(1.25)');
    expect(threes).not.toContain('0 4px 0 rgba(0,0,0,0.18)');
  });
  it('game2048 青色发光/渐变按钮/光晕 pulse 归零', () => {
    expect(game2048).not.toContain('0 0 14px rgba(0,229,255,.45)');
    expect(game2048).not.toContain('background:linear-gradient(135deg,var(--sol-secondary),var(--sol-primary))');
    expect(game2048).not.toContain('0 0 18px color-mix(in srgb,var(--sol-tertiary)');
  });
  it('music 空态插画光晕投影、calculator 显示区白渐变归零', () => {
    expect(music).not.toContain('drop-shadow(0 14px 28px');
    expect(calculator).not.toContain('linear-gradient(180deg, rgba(255,255,255,0.2)');
  });
});

describe('§7.28 · MD3 扁平替代面在场', () => {
  it('flow11 bombFuse 改 M3 错误色状态环，选中态仍是主色状态环', () => {
    expect(flow11).toContain('box-shadow: 0 0 0 3px var(--md-error, #f2b8b5)');
    expect(flow11).toContain('0 0 0 3px var(--md-primary, #a8c7fa)');
  });
  it('threes 瓦片改既有 MD3 海拔令牌单面', () => {
    expect(threes).toContain('var(--md-elevation-2, 0 2px 6px rgba(0,0,0,0.18))');
  });
  it('game2048 实色主容器 + 状态环 pulse + 2048 瓦片状态环', () => {
    expect(game2048).toContain('background:var(--sol-primary);color:var(--md-on-primary,#fff)');
    expect(game2048).toContain('@keyframes pulse{to{box-shadow:0 0 0 3px var(--sol-tertiary)}}');
    expect(game2048).toContain('box-shadow:0 0 0 2px var(--sol-tertiary)');
  });
  it('calculator 显示区实色主容器面', () => {
    expect(calculator).toContain('background: var(--md-primary-container); border-bottom:');
  });
  it('5 应用均带 §7.28 扁平化口径注释', () => {
    for (const s of [flow11, threes, game2048, music, calculator]) expect(s).toContain('§7.28 扁平化');
  });
});

describe('§7.28 · 豁免面零改动（不误伤）', () => {
  it('flow11 身份色板 / rainbowShift / #181 ② 豁免声明仍在', () => {
    expect(flow11).toContain('#181 ②豁免口径：棋子身份色板');
    expect(flow11).toContain('rainbowShift');
    expect(flow11).toContain('.gem-lvl-1');
    expect(flow11).toContain('.gem-special-bomb');
  });
  it('threes 可读性暗角 scrim 与壁纸压暗保留', () => {
    expect(threes).toContain('radial-gradient(circle at 50% 30%');
    expect(threes).toContain('var(--md-scrim, #000)');
    expect(threes).toContain('filter: brightness(0.92)');
  });
  it('camera 取景器上下 scrim 渐变（已令牌化）保留', () => {
    expect(camera).toContain('linear-gradient(180deg, color-mix(in srgb, var(--md-scrim, #000) 65%, transparent)');
  });
  it('dice 金色身份色板 --gold-grad 保留', () => {
    expect(dice).toContain('--gold-grad: linear-gradient(135deg, #F3E5AB');
  });
});
