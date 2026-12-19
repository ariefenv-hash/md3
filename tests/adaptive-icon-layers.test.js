// ==================== adaptive-icon-layers.test.js — 06 点阵矢量层契约 ====================
//
// 选定图案「06 点阵 · grid」三层分离：background / foreground / monochrome。
// 契约：四件 SVG 由 gen-adaptive-icons.mjs 单一真源产出；几何同源、落在 72dp
// 安全区、纯色零渐变零阴影、background 取 --md-h 派生；Web 侧与 APK 侧共用
// 同一组圆点坐标，不为打包再起第二套图标库。

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const src = (p) => readFileSync(resolve(ROOT, p), 'utf8');

const gen = src('scripts/gen-adaptive-icons.mjs');
const bg = src('icons/adaptive/ic-launcher-background.svg');
const fg = src('icons/adaptive/ic-launcher-foreground.svg');
const mono = src('icons/adaptive/ic-launcher-monochrome.svg');
const monoPwa = src('icons/icon-monochrome-512.svg');
const manifest = JSON.parse(src('manifest.webmanifest'));

/** 从 <circle> 抽出 [cx, cy, r] 三元组，供跨层几何同源比对 */
const dots = (s) => [...s.matchAll(/<circle\s+cx="([\d.]+)"\s+cy="([\d.]+)"\s+r="([\d.]+)"/g)]
  .map((m) => m.slice(1).map(Number));

describe('生成器单一真源', () => {
  it('gen-adaptive-icons.mjs 在场且声明 06 点阵真源与 --check 通道', () => {
    expect(gen).toContain('06 点阵 · grid');
    expect(gen).toContain('const DOTS = [');
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
  });

  it('四件路径同源产出，无第二套图标定义', () => {
    expect(gen).toContain("join(ADAPTIVE, 'ic-launcher-background.svg')");
    expect(gen).toContain("join(ADAPTIVE, 'ic-launcher-foreground.svg')");
    expect(gen).toContain("join(ADAPTIVE, 'ic-launcher-monochrome.svg')");
    expect(gen).toContain("join(ROOT, 'icons', 'icon-monochrome-512.svg')");
  });
});

describe('三层几何与视觉纪律', () => {
  it('三层同为 108dp adaptive viewport', () => {
    for (const s of [bg, fg, mono]) {
      expect(s).toContain('viewBox="0 0 108 108"');
      expect(s).toContain('width="108" height="108"');
    }
  });

  it('foreground / monochrome / PWA monochrome 共用同一组 8 圆坐标', () => {
    const want = dots(fg);
    expect(want).toHaveLength(8);
    expect(dots(mono)).toEqual(want);
    expect(dots(monoPwa)).toEqual(want);
  });

  it('8 圆全部落在中心 72dp 安全区内（最大半径 28 ≤ 36）', () => {
    for (const [cx, cy, r] of dots(fg)) {
      expect(Math.hypot(cx - 54, cy - 54) + r).toBeLessThanOrEqual(36);
    }
  });

  it('background 纯色 squircle 由 --md-h 派生，独立文档回退 215', () => {
    expect(bg).toContain('rx="26"');
    expect(bg).toContain('hsl(var(--md-h, 215) 78% 42%)');
  });

  it('foreground 白主体、monochrome 单色 #000，均为透明底', () => {
    expect(fg).toContain('<g fill="#FFFFFF">');
    expect(mono).toContain('<g fill="#000000">');
    expect(monoPwa).toContain('<g fill="#000000">');
    for (const s of [fg, mono, monoPwa]) {
      expect(s).not.toContain('<rect');
      expect(s).not.toContain('style="fill:hsl');
    }
  });

  it('四件零渐变、零阴影、零自造曲线', () => {
    for (const s of [bg, fg, mono, monoPwa]) {
      expect(s).not.toMatch(/linear-gradient|radial-gradient|box-shadow|cubic-bezier/);
    }
  });
});

describe('manifest 与部署链接线', () => {
  it('manifest 仅新增一项 monochrome，原有三项 purpose/尺寸不漂移', () => {
    const m = manifest.icons.find((i) => i.purpose === 'monochrome');
    expect(m).toEqual({
      src: './icons/icon-monochrome-512.svg',
      sizes: '512x512',
      type: 'image/svg+xml',
      purpose: 'monochrome',
    });
    expect(manifest.icons.filter((i) => i.purpose === 'any')).toHaveLength(2);
    expect(manifest.icons.filter((i) => i.purpose === 'maskable')).toHaveLength(1);
  });

  it('icons 目录复制链覆盖 adaptive 子目录（原样复制，不枚举具体文件）', () => {
    const vite = src('vite.config.js');
    expect(vite).toContain("copyDir(path.join(rootDir, 'icons'), path.join(distDir, 'icons'))");
  });

  it('四件实物均在位', () => {
    for (const p of ['icons/adaptive/ic-launcher-background.svg',
      'icons/adaptive/ic-launcher-foreground.svg',
      'icons/adaptive/ic-launcher-monochrome.svg',
      'icons/icon-monochrome-512.svg']) {
      expect(existsSync(resolve(ROOT, p))).toBe(true);
    }
  });
});
