// ==================== adaptive-icon-layers-full.test.js — 46 应用图标三层全量切分 ====================
//
// 契约：aosp-desktop/js/app-icons.js 的 46 个模板由 gen-adaptive-icons.mjs 单一真源切出
// background / foreground / monochrome 三层，零手工重画、零第二份几何。
// 每套：108dp viewport、rx26 全出血底板、前景 translate(4,4) 居中、色值表达式沿用
// 原模板（hsl(calc(var(--md-h,215) …)) 族随动态取色）。
// monochrome = 单色 + alpha：着色归一 #000000，面积 < 最大填充元素 0.35 的 circle/rect
// 类元素经 <mask> 挖成透明洞作「反白标识位」（tint 后露底板，不再只剩一个影），
// path/polygon 恒保留；knockout 索引由 index.json 单一真源登记。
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
const ELEMENT_RE = /<(?:path|circle|rect|g|ellipse|line|polygon|polyline)\b[^>]*>/g;

/** 几何签名：剔除着色与明度属性后的元素属性序列（供 fg/mono 逐值比对） */
const sig = (t) => {
  const m = t.match(/^<(\w+)\b([^>]*)>/);
  if (!m) return t;
  const attrs = [...m[2].matchAll(/([\w-]+)="([^"]*)"/g)]
    .filter(([, k]) => !['fill', 'stroke', 'style', 'opacity', 'mask'].includes(k))
    .map(([a, k, v]) => `${k}=${v}`).join('|');
  return `${m[1]}:${attrs}${/fill="none"/.test(m[2]) ? ':none' : ''}`;
};
const elements = (s) => [...s.matchAll(ELEMENT_RE)].map((m) => m[0]);
/** monochrome 里的两组元素：mask 挖空组 + 主剪影组（坐标系同构） */
const monoGroups = (s) => {
  const tail = s.replace(/<defs>[\s\S]*?<\/defs>/, ''); // 剥掉 defs，避免误取 mask 内挖空组
  return {
    knock: elements((s.match(/<mask\b[\s\S]*?<\/mask>/) || [''])[0]),
    main: elements((tail.match(/<g transform="translate\(4,4\)">[\s\S]*/) || [''])[0]), // 到末尾，嵌套 </g> 不截断
    rootG: (tail.match(/^[\s\S]*?<g([^>]*)>/) || [])[1] || '',
    maskG: (s.match(/<mask\b[\s\S]*?<g([^>]*)>/) || [])[1] || '',
  };
};

describe('生成器与单一真源', () => {
  it('app-icons.js 恰 46 个模板，生成器按同源正则切全量', () => {
    expect(blocks).toHaveLength(46);
    expect(gen).toContain("matchAll(/^  (\\w+): `([\\s\\S]*?)`,/gm)");
    expect(gen).toContain('blocks.length !== 46');
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
  });

  it('生成器保有 06 点阵样板、挖空规则与索引生成件', () => {
    expect(gen).toContain('06 点阵 · grid');
    expect(gen).toContain('const KNOCKOUT_RATIO = 0.35');
    expect(gen).toContain('const buildMonochrome = (key, lines, tagLines)');
    expect(gen).toContain('const tagLines = []');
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
      expect(m, k).toContain('transform="translate(4,4)"');
      expect(f, k).not.toContain('<rect width="108"');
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
      const rest = inner.slice(0, baseM.index) + inner.slice(baseM.index + baseM[0].length);
      const fg = src(layer(key, 'foreground'));
      for (const tag of [...rest.matchAll(ELEMENT_RE)]) {
        expect(fg, key + ' ' + tag[0].slice(0, 50)).toContain(tag[0]);
      }
    }
  });
});

describe('monochrome 单色 + alpha 与反白标识位', () => {
  it('46 套 fg/mono 几何逐值守恒：主剪影组 ∪ 挖空组按索引还原 = foreground 全序列', () => {
    for (const k of keys) {
      const fg = elements(src(layer(k, 'foreground'))).slice(1); // 去掉外层 <g>
      const mono = src(layer(k, 'monochrome'));
      const g = monoGroups(mono);
      const knockIdx = index.apps.find((r) => r.key === k).knockout;
      // 按登记索引从 fg 取挖空元素，其余为主剪影
      const wantKnock = knockIdx.map((i) => fg[i]);
      const wantMain = fg.filter((_, i) => !knockIdx.includes(i));
      expect(g.knock.slice(2).map(sig), k + ' knock').toEqual(wantKnock.map(sig)); // 去 mask 亮度底 rect + 挖空组 <g>
      expect(g.main.slice(1).map(sig), k + ' main').toEqual(wantMain.map(sig));   // 去主剪影组 <g>
      expect(knockIdx.length + wantMain.length, k).toBe(fg.length);
    }
  });

  it('30 套有反白标识位、共 87 处，mask id 逐套唯一', () => {
    const withKnock = index.apps.filter((r) => r.knockout.length > 0);
    expect(withKnock).toHaveLength(30);
    expect(index.knockout_count).toBe(87);
    expect(index.knockout_ratio).toBe(0.35);
    const ids = [];
    for (const k of keys) {
      const s = src(layer(k, 'monochrome'));
      const m = s.match(/<mask id="([^"]+)"/);
      if (m) ids.push(m[1]);
      expect((s.match(/<mask\b/g) || []).length, k).toBe(index.apps.find((r) => r.key === k).knockout.length ? 1 : 0);
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('knockout-msg');
  });

  it('坐标系同构：mask 挂无 transform 根 g，挖空组与主剪影组同一 translate（偏位错位根治）', () => {
    for (const k of keys) {
      const s = src(layer(k, 'monochrome'));
      const g = monoGroups(s);
      expect(g.rootG, k + ' 根 g 无 transform').not.toMatch(/transform=/);
      const mainT = (s.match(/<g[^>]*transform="([^"]+)"/) || [])[1] || '';
      expect(mainT, k + ' 主剪影组平移').toBe('translate(4,4)');
      if (!g.maskG) continue; // 无标识位者无 mask 内容组
      const maskT = (g.maskG.match(/transform="([^"]+)"/) || [])[1] || '';
      expect(maskT, k + ' 挖空组平移').toBe('translate(4,4)');
      // 主剪影组与挖空组显式同平移，杜绝一组平移、一组不平移的 4dp 错位
      expect(s, k).toContain(`<g transform="${maskT}">`);
      expect(mainT, k + ' 主剪影组同构').toBe(maskT);
    }
  });

  it('白色主体/高光一律不挖（weather 云 / phone 听筒 / contacts 头等关键形状完整）', () => {
    for (const r of index.apps) {
      const fg = elements(src(r.foreground)).slice(1);
      expect(r.knockout.every((i) => !/fill="#FFFFFF"/i.test(fg[i])), r.key + ' 挖空含白主体').toBe(true);
    }
    for (const k of ['weather', 'phone']) {
      expect(index.apps.find((r) => r.key === k).knockout, k).toEqual([]);
    }
  });

  it('mask 亮度底为白、挖空组着色为 #000000；tint 后形成反白洞', () => {
    for (const r of index.apps.filter((a) => a.knockout.length)) {
      const s = src(r.monochrome);
      expect(s, r.key).toContain('<rect width="108" height="108" fill="#ffffff"/>');
      const mask = s.match(/<mask\b[\s\S]*?<\/mask>/)[0];
      const colors = [...mask.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,8})"/g)].map((m) => m[1].toUpperCase());
      expect(new Set(colors), r.key).toEqual(new Set(['#FFFFFF', '#000000']));
    }
  });

  it('除 mask 亮度底外，monochrome 零 hsl / 零白 / 零渐变阴影，着色仅 #000000', () => {
    for (const k of keys) {
      const s = src(layer(k, 'monochrome')).replace(/<defs>[\s\S]*?<\/defs>/, '');
      expect(s, k).not.toMatch(/hsl\(|#FFFFFF|linear-gradient|radial-gradient|box-shadow|cubic-bezier/);
      const colors = [...s.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,8})"/g)].map((m) => m[1].toUpperCase());
      expect(new Set(colors).size, k).toBeLessThanOrEqual(1);
      if (colors.length) expect(colors[0], k).toBe('#000000');
    }
  });

  it('fill="none" 描边框数量 fg/mono 一致（不因归一被误填实）', () => {
    let n = 0;
    const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
    for (const k of keys) {
      const f = (strip(src(layer(k, 'foreground'))).match(/fill="none"/g) || []).length;
      const m = (strip(src(layer(k, 'monochrome'))).match(/fill="none"/g) || []).length;
      expect(m, k).toBe(f);
      n += f;
    }
    expect(n).toBeGreaterThan(0);
  });

  it('143 件 g 开闭合配平（含 rotate 嵌套 g 的 phone / game2048 monochrome 结构合法）', () => {
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) {
      const s = src(layer(k, l));
      expect((s.match(/<g\b/g) || []).length, `${k}/${l} 开 g`).toBe((s.match(/<\/g>/g) || []).length);
    }
    for (const k of ['phone', 'game2048']) {
      const s = src(layer(k, 'monochrome'));
      expect(s, k).toContain('<g transform="rotate(');
    }
  });

  it('143 件生成件零渐变零阴影', () => {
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
      expect(Array.isArray(r.knockout)).toBe(true);
    }
  });

  it('索引如实登记挖空口径与 72dp 安全区边界，不虚报逐元素合规', () => {
    expect(index.safe_zone).toBe(72);
    expect(index.note).toContain('72dp 安全区由系统遮罩裁切保证');
    expect(index.note).toContain('反白标识位');
    expect(index.note).toContain('杜绝跨渲染管线的 4dp 偏位错位');
    expect(index.note).toContain('单色 + alpha');
  });

  it('icons/ 整目录复制链覆盖 adaptive/apps（原样复制，不枚举具体文件）', () => {
    expect(src('vite.config.js')).toContain("copyDir(path.join(rootDir, 'icons'), path.join(distDir, 'icons'))");
  });

  it('现有运行时图标模板零改动（纯增量资产）', () => {
    expect(appSrc).toContain('export const APP_ICONS = {');
    expect(appSrc).toContain('<svg viewBox="0 0 100 100" width="100%" height="100%">');
  });
});
