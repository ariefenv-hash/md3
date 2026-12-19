// ==================== adaptive-icon-layers-full.test.js — 46 应用图标三层全量切分 ====================
//
// 契约：aosp-desktop/js/app-icons.js 的 46 个模板由 gen-adaptive-icons.mjs 单一真源切出
// background / foreground / monochrome 三层，零手工重画、零第二份几何。
// 每套：108dp viewport、rx26 全出血底板、前景 translate(4,4) 居中、色值表达式沿用
// 原模板（hsl(calc(var(--md-h,215) …)) 族随动态取色）；monochrome 为 foreground 着色
// 归一 #000000 的产物，几何坐标逐值守恒、fill="none" 描边语义保留。
// 现有运行时渲染（APP_ICONS 模板串）零改动，纯增量资产。

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const src = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const has = (p) => existsSync(resolve(ROOT, p));

const gen = src('scripts/gen-adaptive-icons.mjs');
const appSrc = src('aosp-desktop/js/app-icons.js');
const index = JSON.parse(src('icons/adaptive/apps/index.json'));

/** 与生成器同源的 key 提取（零硬编码清单） */
const blocks = [...appSrc.matchAll(/^  (\w+): `([\s\S]*?)`,/gm)].map((m) => ({ key: m[1], body: m[2] }));
const keys = blocks.map((b) => b.key);
const layer = (k, n) => `icons/adaptive/apps/${k}/${n}.svg`;

/** 抽出 SVG 元素的几何属性序列（去着色，供 fg/mono 逐值比对） */
const geometry = (s) => {
  const tags = [...s.matchAll(/<(path|circle|rect|g|ellipse|line|polygon|polyline)\b([^>]*)>/g)];
  return tags.map((m) => {
    const attrs = [...m[2].matchAll(/([\w-]+)="([^"]*)"/g)]
      .filter(([, k]) => !['fill', 'stroke', 'style'].includes(k))
      .map(([a, k, v]) => `${k}=${v}`).join('|');
    return `${m[1]}:${attrs}`;
  });
};
/** 归一后的几何序列（含 fill="none" 语义标记） */
const shapeSig = (s) => [...s.matchAll(/<(path|circle|rect|g|ellipse|line|polygon|polyline)\b([^>]*)>/g)]
  .map((m) => `${m[1]}:${[...m[2].matchAll(/([\w-]+)="([^"]*)"/g)]
    .filter(([, k]) => !['fill', 'stroke', 'style'].includes(k))
    .map(([a, k, v]) => `${k}=${v}`).join('|')}${/fill="none"/.test(m[2]) ? ':none' : ''}`);

describe('生成器与单一真源', () => {
  it('app-icons.js 恰 46 个模板，生成器按同源正则切全量', () => {
    expect(blocks).toHaveLength(46);
    expect(gen).toContain("matchAll(/^  (\\w+): `([\\s\\S]*?)`,/gm)");
    expect(gen).toContain('blocks.length !== 46');
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
  });

  it('生成器同时保有 06 点阵 launcher 样板与索引生成件', () => {
    expect(gen).toContain('06 点阵 · grid');
    expect(gen).toContain("join(ADAPTIVE, 'ic-launcher-background.svg')");
    expect(gen).toContain("join(APPS_DIR, 'index.json')");
  });
});

describe('46 套三层全量在位与结构', () => {
  it('46×3 = 138 件矢量层全部在场', () => {
    let n = 0;
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) {
      expect(has(layer(k, l)), layer(k, l)).toBe(true);
      n++;
    }
    expect(n).toBe(138);
  });

  it('每套三层同为 108dp viewport / rx26 底板 / 前景平移 4 居中', () => {
    for (const k of keys) {
      const b = src(layer(k, 'background'));
      const f = src(layer(k, 'foreground'));
      const m = src(layer(k, 'monochrome'));
      for (const s of [b, f, m]) expect(s, k).toContain('viewBox="0 0 108 108"');
      expect(b, k).toContain('<rect width="108" height="108" rx="26"');
      expect(f, k).toContain('<g transform="translate(4,4)">');
      expect(m, k).toContain('<g transform="translate(4,4)">');
      expect(f, k).not.toContain('<rect width="108"');
      expect(m, k).not.toContain('<rect width="108"');
    }
  });

  it('background 色值表达式逐字沿用原模板底板（含 --md-h 动态取色族）', () => {
    let dynamic = 0;
    for (const { key, body } of blocks) {
      const baseM = body.match(/<rect width="100" height="100" rx="24"([^>]*)\/>/);
      expect(baseM, key).not.toBeNull();
      const attrs = baseM[1].trim();
      expect(src(layer(key, 'background')), key).toContain(`${attrs}/>`);
      if (attrs.includes('var(--md-h')) dynamic++;
    }
    expect(dynamic).toBe(36);
  });

  it('foreground 的坐标/注释/透明度属性逐字沿用原模板其余元素', () => {
    for (const { key, body } of blocks) {
      const inner = body.match(/<svg[^>]*>([\s\S]*?)<\/svg>/)[1];
      const baseM = inner.match(/<rect width="100" height="100" rx="24"[^>]*\/>/);
      const rest = (inner.slice(0, baseM.index) + inner.slice(baseM.index + baseM[0].length));
      const fg = src(layer(key, 'foreground'));
      for (const tag of [...rest.matchAll(/<(?:path|circle|rect|g|ellipse|line|polygon|polyline)\b[^>]*>/g)]) {
        expect(fg, key + ' ' + tag[0].slice(0, 50)).toContain(tag[0]);
      }
    }
  });
});

describe('monochrome 归一纪律', () => {
  it('46 套 fg/mono 几何序列逐值守恒（含 fill="none" 语义）', () => {
    for (const k of keys) {
      expect(shapeSig(src(layer(k, 'monochrome'))), k).toEqual(shapeSig(src(layer(k, 'foreground'))));
    }
  });

  it('monochrome 零 hsl / 零白 / 零渐变阴影，着色仅 #000000', () => {
    for (const k of keys) {
      const s = src(layer(k, 'monochrome'));
      expect(s, k).not.toMatch(/hsl\(|#FFFFFF|linear-gradient|radial-gradient|box-shadow|cubic-bezier/);
      const colors = [...s.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,8})"/g)].map((m) => m[1].toUpperCase());
      expect(new Set(colors).size, k).toBeLessThanOrEqual(1);
      if (colors.length) expect(colors[0], k).toBe('#000000');
    }
  });

  it('fill="none" 描边框数量 fg/mono 一致（不因归一被误填实）', () => {
    let n = 0;
    const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, ''); // 注释文本不参与属性计数
    for (const k of keys) {
      const f = (strip(src(layer(k, 'foreground'))).match(/fill="none"/g) || []).length;
      const m = (strip(src(layer(k, 'monochrome'))).match(/fill="none"/g) || []).length;
      expect(m, k).toBe(f);
      n += f;
    }
    expect(n).toBeGreaterThan(0);
  });

  it('143 件生成件零渐变零阴影（launcher 样板 + 138 应用层 + 索引）', () => {
    const all = [];
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) all.push(src(layer(k, l)));
    for (const p of ['icons/adaptive/ic-launcher-background.svg', 'icons/adaptive/ic-launcher-foreground.svg',
      'icons/adaptive/ic-launcher-monochrome.svg', 'icons/icon-monochrome-512.svg',
      'icons/adaptive/apps/index.json']) all.push(src(p));
    expect(all).toHaveLength(143);
    for (const s of all) expect(s).not.toMatch(/linear-gradient|radial-gradient|box-shadow|<feDropShadow/);
  });
});

describe('索引生成件与部署链', () => {
  it('index.json 46 项、key 全集与 app-icons.js 一致、路径指向实物', () => {
    expect(index.count).toBe(46);
    expect(index.dynamic_count).toBe(36);
    expect(index.viewport).toBe(108);
    expect(index.base_rx).toBe(26);
    expect(index.foreground_offset).toBe(4);
    expect(index.layers).toEqual(['background', 'foreground', 'monochrome']);
    expect(index.apps.map((r) => r.key)).toEqual(keys);
    for (const r of index.apps) {
      for (const l of ['background', 'foreground', 'monochrome']) {
        expect(r[l]).toBe(layer(r.key, l));
        expect(has(r[l])).toBe(true);
      }
      const attrs = src(r.background).match(/<rect[^>]*rx="26"([^>]*)\/>/)[1];
      expect(r.dynamic).toBe(attrs.includes('var(--md-h'));
    }
  });

  it('索引如实登记 72dp 安全区口径，不虚报逐元素合规', () => {
    expect(index.safe_zone).toBe(72);
    expect(index.note).toContain('72dp 安全区由系统遮罩裁切保证');
  });

  it('icons/ 整目录复制链覆盖 adaptive/apps（原样复制，不枚举具体文件）', () => {
    expect(src('vite.config.js')).toContain("copyDir(path.join(rootDir, 'icons'), path.join(distDir, 'icons'))");
  });

  it('现有运行时图标模板零改动（纯增量资产）', () => {
    expect(appSrc).toContain('export const APP_ICONS = {');
    expect(appSrc).toContain('<svg viewBox="0 0 100 100" width="100%" height="100%">');
  });
});
