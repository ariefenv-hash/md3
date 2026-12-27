// ==================== cd-layer-p2-complete.test.js — §7.29 P0 内容密度收口守护 ====================
// 口径：18 家剩余应用按 P1/P2 已验证范式补齐同页内容资料层；
//       每条 <b>KEY</b> 必须在该应用「注入块之外」的原始源码文本里真实在盘（零自造）。
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const APPS = join(ROOT, 'aosp-desktop/apps');
const P2 = ['archive', 'books', 'calculator', 'calendar', 'camera', 'clock-app',
  'dice', 'flow11', 'game2048', 'messages', 'music', 'pdf', 'photos', 'python',
  'safari', 'threes', 'translate', 'weather'];

// §7.38 二次实现退役后资料层在册条目数（零自造：每条仍须在注入块外源码可查）
const SEC738_ENTRIES = { calculator: 14, game2048: 15, threes: 15 }; // 其余 16，合计 284
const density = JSON.parse(readFileSync(join(ROOT, 'docs/audits/content-density.json'), 'utf8'));
const byId = Object.fromEntries(density.apps.map((a) => [a.id, a]));
const sh = readFileSync(join(APPS, 'shortcuts/index.html'), 'utf8');
const ra = readFileSync(join(APPS, 'radio/index.html'), 'utf8');
const css = sh.match(/<style data-cd="1">[\s\S]*?<\/style>/)[0];
const js = ra.match(/<script data-cd="1">[\s\S]*?<\/script>/)[0];
const read = (id) => readFileSync(join(APPS, id, 'index.html'), 'utf8');
/** 与 gen-content-density.readAppText 同口径：合并应用目录源码，剥离注入块 */
function original(id) {
  const parts = [];
  const walk = (p) => {
    for (const n of readdirSync(p)) {
      const f = join(p, n), st = statSync(f);
      if (st.isDirectory()) { if (n !== 'vendor') walk(f); continue; }
      if (!/\.(html|css|js|mjs)$/.test(n) || /\.min\./.test(n)) continue;
      parts.push(readFileSync(f, 'utf8'));
    }
  };
  walk(join(APPS, id));
  return parts.join('\n').replace(/<style data-cd="1">[\s\S]*?<\/style>/, '')
    .replace(/<button class="cd-entry"[\s\S]*?<\/script>\s*<\/body>/, '</body>');
}

describe('§7.29 · P0 口径收口', () => {
  it('36 应用全达标、零偏薄、零严重', () => {
    expect(density.appsCount).toBe(36);
    expect(density.tally).toEqual({ 达标: 36, 偏薄: 0, 严重: 0 });
    for (const a of density.apps) expect(a.failed, a.id).toEqual([]);
  });
  it('18 家交付面六维齐备', () => {
    for (const id of P2) {
      const a = byId[id];
      expect(a, id).toBeTruthy();
      expect(a.tier, id).toBe('达标');
      // §7.38：二次实现退役带走的资料条目 → calculator 14 / game2048 15，其余 16
      expect(a.detail.entries, id).toBe(SEC738_ENTRIES[id] ?? 16);
      // panes/tabs 含接线选择器里的字面量（范式统一后每家恒 4 / 6，与 P1 同款）
      expect(a.detail.panes, id).toBe(4);
      expect(a.detail.tabs, id).toBe(6);
      expect(a.detail.carriers, id).toBe(6);
      expect(a.checks.D6, id).toBe(true);
    }
  });
});

describe('§7.29 · 范式逐字同源', () => {
  it('18 家 CSS 块与 shortcuts 逐字相同、接线与 radio 逐字相同', () => {
    for (const id of P2) {
      const s = read(id);
      expect(s.match(/<style data-cd="1">[\s\S]*?<\/style>/)[0], id).toBe(css);
      expect(s.match(/<script data-cd="1">[\s\S]*?<\/script>/)[0], id).toBe(js);
      expect(s, id).toContain('role="tablist"');
      expect(s, id).toContain('>内容</button>');
      expect(s, id).toContain('class="cd-layer cd-hide"');
      expect(s, id).toContain('data-cd-close');
      expect(s, id).not.toContain('data-cd-launcher');
      expect(s, id).not.toMatch(/data-cd-pane[^>]*\bhidden\b/);
    }
  });
  it('接线块零 innerHTML、零定时器（沿用 P1 纪律）', () => {
    for (const id of P2) {
      const tail = read(id).slice(read(id).indexOf('<script data-cd="1">'));
      expect(tail, id).not.toContain('innerHTML');
      expect(tail, id).not.toMatch(/setTimeout|setInterval/);
    }
  });
});

describe('§7.29 · 284 条资料真值在盘（零自造）', () => {
  it('每条 <b>KEY</b> 都在注入块之外的原始源码里可查', () => {
    let n = 0;
    for (const id of P2) {
      const s = read(id), orig = original(id);
      const keys = [...s.matchAll(/<div class="cd-item" data-cd-entry><b>([^<]+)<\/b>/g)].map((m) => m[1]);
      expect(keys.length, id).toBe(SEC738_ENTRIES[id] ?? 16);
      for (const k of keys) {
        expect(orig, `${id} :: ${k}`).toMatch(new RegExp('(?<![\\w$])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w$])'));
        n++;
      }
    }
    // §7.38：18 家 288 条 → 284 条（calculator −2 / game2048 −1 / threes −1，随二次实现退役）
    expect(n).toBe(284);
    // 负向锚：退役的接线标记不得回潮进资料层
    for (const k of ['applyThemeFromHue', 'data-preset']) expect(read('calculator')).not.toContain(`<b>${k}</b>`);
    for (const k of ['SOL_THEME_KEY', 'THEMES']) expect(read('game2048')).not.toContain(`<b>${k}</b>`);
    expect(read('threes')).not.toContain('<b>applyBg</b>');
  });
});

describe('§7.29 · 生成件单真源', () => {
  it('全量扫描一致性：应用数 = apps/ 实际目录数', () => {
    const dirs = readdirSync(APPS).filter((n) => statSync(join(APPS, n)).isDirectory() && n !== '_shared');
    expect(density.appsCount).toBe(dirs.length);
    expect(density.apps.map((a) => a.id)).toEqual(dirs.sort());
  });
});
