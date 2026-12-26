// ==================== adaptive-icon-layers-full.test.js — APP_ICONS 本体三层全量切分 ====================
//
// 契约：aosp-desktop/js/app-icons.js 的 APP_ICONS 本体模板由 gen-adaptive-icons.mjs
// 单一真源切出 background / foreground / monochrome 三层，零手工重画、零第二份几何。
// 每套：108dp viewport、rx26 全出血底板、前景 translate(4,4) 居中、色值表达式沿用
// 原模板（hsl(calc(var(--md-h,215) …)) 族随动态取色）。
// monochrome = 单色 + alpha：非白、面积 < 最大填充元素 0.35 的 circle/rect 类元素
// 经 <mask> 挖成透明洞作「反白标识位」，白色主体/高光一律保留、path/polygon 恒保留；
// mask 挂无 transform 根 g，挖空组与主剪影组显式同构平移（#7.19 偏位错位根治）。
// 运行时渲染（APP_ICONS 模板串）与已退役应用零残留由本文件一并守护。

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const src = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const has = (p) => existsSync(resolve(ROOT, p));

const gen = src('scripts/gen-adaptive-icons.mjs');
const appSrc = src('aosp-desktop/js/app-icons.js');
const index = JSON.parse(src('icons/adaptive/apps/index.json'));

/** 与生成器同源的 key 提取（零硬编码清单；含带连字符引号 key） */
const BLOCK_RE = /^  (?:'([\w-]+)'|(\w+)): `([\s\S]*?)`,/gm;
const blocks = [...appSrc.matchAll(BLOCK_RE)].map((m) => ({ key: m[1] || m[2], body: m[3] }));
const keys = blocks.map((b) => b.key);
const layer = (k, n) => `icons/adaptive/apps/${k}/${n}.svg`;
const ELEMENT_RE = /<(?:path|circle|rect|g|ellipse|line|polygon|polyline)\b[^>]*>/g;
/** 已随独立户口一起退役的图标 key（合并真身不再有独立桌面图标） */
const RETIRED = ['gravity', 'piano', 'bytebeat', 'ping', 'drawcircle', 'python', 'archive', 'pdf', 'stt'];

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
    main: elements((tail.match(/<g transform="translate\(4,4\)">[\s\S]*/) || [''])[0]),
    rootG: (tail.match(/^[\s\S]*?<g([^>]*)>/) || [])[1] || '',
    maskG: (s.match(/<mask\b[\s\S]*?<g([^>]*)>/) || [])[1] || '',
  };
};

describe('生成器与单一真源', () => {
  it('APP_ICONS 本体块与生成器同源正则一致（含连字符引号 key）', () => {
    expect(blocks.length).toBeGreaterThanOrEqual(40);
    expect(new Set(keys).size).toBe(blocks.length);
    expect(gen).toContain("matchAll(/^  (?:'([\\w-]+)'|(\\w+)): `([\\s\\S]*?)`,/gm)");
    expect(gen).toContain('blocks.length < 30');
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
  });

  it('生成器保有 06 点阵样板、挖空规则与索引生成件', () => {
    expect(gen).toContain('06 点阵 · grid');
    expect(gen).toContain('const KNOCKOUT_RATIO = 0.35');
    expect(gen).toContain('const buildMonochrome = (key, lines, tagLines)');
    expect(gen).toContain("join(APPS_DIR, 'index.json')");
  });

  it('退役应用图标零残留：APP_ICONS 本体与 adaptive 目录都不再出现', () => {
    for (const k of RETIRED) {
      expect(keys, k).not.toContain(k);
      expect(has(layer(k, 'monochrome')), k).toBe(false);
      expect(index.apps.some((r) => r.key === k), k).toBe(false);
    }
    expect(RETIRED.every((k) => !new RegExp(`^  (?:'${k}'|${k}):`, 'm').test(appSrc))).toBe(true);
  });

  it('camelCase 应用 id 归一到既有连字符图标真身（零第二份 SVG）', () => {
    expect(appSrc).toContain("APP_ICONS['codeEditor'] = APP_ICONS['code-editor']");
    expect(appSrc).toContain("APP_ICONS['midiPlayer'] = APP_ICONS['midi-player']");
  });
});

describe('本体套数三层全量在位与结构', () => {
  it('本体 × 3 = 矢量层全部在场', () => {
    let n = 0;
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) {
      expect(has(layer(k, l)), layer(k, l)).toBe(true);
      n++;
    }
    expect(n).toBe(keys.length * 3);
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
    expect(dynamic).toBe(index.dynamic_count);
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
  it('全部套 fg/mono 几何逐值守恒：主剪影组 ∪ 挖空组按索引还原 = foreground 全序列', () => {
    for (const k of keys) {
      const fg = elements(src(layer(k, 'foreground'))).slice(1);
      const mono = src(layer(k, 'monochrome'));
      const g = monoGroups(mono);
      const knockIdx = index.apps.find((r) => r.key === k).knockout;
      const wantKnock = knockIdx.map((i) => fg[i]);
      const wantMain = fg.filter((_, i) => !knockIdx.includes(i));
      expect(g.knock.slice(2).map(sig), k + ' knock').toEqual(wantKnock.map(sig));
      expect(g.main.slice(1).map(sig), k + ' main').toEqual(wantMain.map(sig));
      expect(knockIdx.length + wantMain.length, k).toBe(fg.length);
    }
  });

  it('有反白标识位的套数与处数由索引给出，mask id 逐套唯一', () => {
    const withKnock = index.apps.filter((r) => r.knockout.length > 0);
    expect(withKnock.length).toBeGreaterThan(20);
    expect(index.knockout_count).toBe(index.apps.reduce((n, r) => n + r.knockout.length, 0));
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
      if (!g.maskG) continue;
      const maskT = (g.maskG.match(/transform="([^"]+)"/) || [])[1] || '';
      expect(maskT, k + ' 挖空组平移').toBe('translate(4,4)');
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

  it('全部生成件 g 开闭合配平（含 rotate 嵌套 g 的 phone / game2048 monochrome 结构合法）', () => {
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) {
      const s = src(layer(k, l));
      expect((s.match(/<g\b/g) || []).length, `${k}/${l} 开 g`).toBe((s.match(/<\/g>/g) || []).length);
    }
    // 嵌套 g 结构守恒：foreground 有 rotate 的套，monochrome 必须同形保留
    let nested = 0;
    for (const k of keys) {
      const f = src(layer(k, 'foreground'));
      if (!f.includes('<g transform="rotate(')) continue;
      expect(src(layer(k, 'monochrome')), k).toContain('<g transform="rotate(');
      nested++;
    }
    expect(nested).toBeGreaterThan(0);
  });

  it('全部生成件零渐变零阴影', () => {
    const all = [];
    for (const k of keys) for (const l of ['background', 'foreground', 'monochrome']) all.push(src(layer(k, l)));
    for (const p of ['icons/adaptive/ic-launcher-background.svg', 'icons/adaptive/ic-launcher-foreground.svg',
      'icons/adaptive/ic-launcher-monochrome.svg', 'icons/icon-monochrome-512.svg',
      'icons/adaptive/apps/index.json']) all.push(src(p));
    expect(all).toHaveLength(keys.length * 3 + 5);
    for (const s of all) expect(s).not.toMatch(/linear-gradient|radial-gradient|box-shadow|<feDropShadow/);
  });
});

describe('索引生成件与部署链', () => {
  it('index.json 项数与 key 全集与 APP_ICONS 本体一致、路径指向实物', () => {
    expect(index.count).toBe(keys.length);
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
    expect(index.note).toContain('单色 + alpha');
    expect(index.note).toContain('杜绝跨渲染管线的 4dp 偏位错位');
  });

  it('icons/ 整目录复制链覆盖 adaptive/apps（原样复制，不枚举具体文件）', () => {
    expect(src('vite.config.js')).toContain("copyDir(path.join(rootDir, 'icons'), path.join(distDir, 'icons'))");
  });

  it('现有运行时图标模板零改动（纯增量资产）', () => {
    expect(appSrc).toContain('export const APP_ICONS = {');
    expect(appSrc).toContain('<svg viewBox="0 0 100 100" width="100%" height="100%">');
  });
});

// ==================== §7.33 音乐双音符：单一连续轮廓重构（拼接几何根治） ====================
// 旧口径（§7.32）靠调 rect/circle/polygon 坐标让符干"压入"符头，边界始终不连续。
// 新口径：音符是单条闭合 path 的并集轮廓，符头弧/两干/斜梁天然相接；
// 旧断言按「零断言删除、零阈值放宽」重锚为新真值 + 旧拼接阴性 + 阳性替代锚。
describe('§7.33 · music 双音符为单一连续闭合 path', () => {
  const fg = src(layer('music', 'foreground'));
  const mo = src(layer('music', 'monochrome'));
  const body = (blocks.find((b) => b.key === 'music') || {}).body || '';
  const D = 'M44 36 L64 28 L68 28 L68 52 C68 56.4 64.4 60 60 60 '
          + 'C55.6 60 52 56.4 52 52 C52 47.6 55.6 44 60 44 '
          + 'C61.5 44 62.9 44.4 64 45.1 L64 37.6 L48 44 L48 60 '
          + 'C48 64.4 44.4 68 40 68 C35.6 68 32 64.4 32 60 '
          + 'C32 55.6 35.6 52 40 52 C41.5 52 42.9 52.4 44 53.1 Z';

  it('真源 / foreground / monochrome 的 path 逐值同源，且是唯一音符图形元素', () => {
    for (const t of [body, fg, mo]) {
      expect(t).toContain(`d="${D}"`);
      expect((t.match(/<path\b/g) || []).length).toBe(1);
      // 旧拼接件全部退役：双圆符头 / 两根符干 rect / 斜梁 polygon
      expect(t).not.toContain('<circle cx="40" cy="60"');
      expect(t).not.toContain('<circle cx="60" cy="52"');
      expect(t).not.toMatch(/<rect x="(?:44|47|64|67)"/);
      expect(t).not.toContain('<polygon');
      expect(t).not.toContain('x="47" y="34"');
      expect(t).not.toContain('44,34 68,26 68,34 44,42');
      expect(t).not.toContain('47,34 71,26');
    }
  });
  it('轮廓闭合、含符头圆弧与符干/梁直线，笔画宽度与视觉重心守恒', () => {
    expect(D.trim().endsWith('Z')).toBe(true);
    expect((D.match(/\bC/g) || []).length).toBe(8);          // 两符头各四段三次曲线
    expect((D.match(/\bL/g) || []).length).toBe(6);          // 右干右缘 / 梁上边 / 右干顶 / 左干右缘 / 梁下边 / 右干左缘
    // 左干 x∈[44,48]、右干 x∈[64,68]：宽 4；梁上下边各跨 (44,36)→(64,28) / (64,37.6)→(48,44)
    expect(D.startsWith('M44 36')).toBe(true);
    expect(D).toContain('L64 28 L68 28');
    expect(D).toContain('L64 37.6 L48 44');
    // 白黑胶圆底仍是主体，零偏移
    for (const t of [body, fg, mo]) expect(t).toContain('<circle cx="50" cy="50" r="34"');
  });
  it('单色层把整条轮廓挖成一处连续透明洞，tint 后露出完整音符剪影', () => {
    const row = index.apps.find((r) => r.key === 'music');
    expect(row.knockout).toEqual([1]);           // 白圆底索引 0，path 主轮廓索引 1
    expect(row.dynamic).toBe(true);
    expect(mo).toContain('<mask id="knockout-music"');
    expect(mo).toContain('<defs>');
    expect(mo).toContain('小元素挖空为反白标识位 1 处');
    // 洞是完整 path 而非零碎小元素：mask 组内恰一件，且与 foreground 的 d 逐值同源
    const mask = mo.match(/<mask\b[\s\S]*?<\/mask>/)[0];
    expect((mask.match(/<path\b/g) || []).length).toBe(1);
    expect(mask).toContain(`d="${D}"`);
    expect(mask).not.toContain('<circle');
    expect(mask).not.toContain('<rect x=');
    // 主剪影组只剩白圆底（归一后实心），洞区由系统 tint 露浅底形成音符
    const main = mo.replace(/<defs>[\s\S]*?<\/defs>/, '');
    expect((main.match(/<circle\b/g) || []).length).toBe(1);
    expect(main).not.toContain('<path');
    expect(index.knockout_count).toBe(index.apps.reduce((n, r) => n + r.knockout.length, 0));
  });
  it('真源声明驱动、calendar / map 等「白圆 + path」套零误伤', () => {
    expect(body).toContain('adaptive: outline-knockout');
    expect(gen).toContain("l.includes('adaptive: outline-knockout')");
    expect(index.note).toContain('outline-knockout');
    for (const k of ['calendar', 'map']) {
      expect(index.apps.find((r) => r.key === k).knockout, k).toEqual([]);
    }
    // 全库仅 music 一套声明该语义
    expect(keys.filter((k) => (blocks.find((b) => b.key === k) || {}).body?.includes('adaptive: outline-knockout'))).toEqual(['music']);
  });
  it('动态取色表达式、退役角标与零渐变零阴影口径不回潮', () => {
    expect(fg).toContain('hsl(calc(var(--md-h,215) - 13.73) 96.34% 32.16%)');
    expect(fg).toContain('品牌青绿角标退役');
    for (const t of [fg, mo]) {
      expect(t).not.toContain('linearGradient');
      expect(t).not.toContain('box-shadow');
      expect(t).not.toContain('drop-shadow');
    }
    expect(mo).not.toContain('hsl(');
    expect(mo).not.toContain('#FFFFFF');
  });
});
