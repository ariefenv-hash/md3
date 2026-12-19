// ==================== settings-controls-verdict.test.js — P3′ 裁决 + P4′ 清零守护 ====================
// 背景：设置重构收尾两批。P3′ 终裁「两条控件通道逐值同源、不做类名替换、勾叉保持」；
//   P4′ 把 S6 自造样式残留清零（渐变/裸值阴影/非真值曲线）并把 S2 改为单调守护。
// 本件只钉口径与守恒，不改任何运行代码、不降级既有断言。

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const UNIFIED = 'aosp-desktop/apps/_shared/m3e-controls.css';
const HOST = 'aosp-desktop/css/md3-theme.css';
const CONTROLS = 'aosp-desktop/js/m3-controls.js';
const SETTINGS = 'aosp-desktop/js/apps/settings.js';
const TWOPANE = 'aosp-desktop/css/settings-two-pane.css';
const BOUNDARY = 'docs/reference/packages-apps-settings/BOUNDARY.md';

describe('P3′ 逐值同源：唯一数值定义处 = 统一层', () => {
  const u = src(UNIFIED), h = src(HOST), c = src(CONTROLS);

  it('统一层 :root 定义全套 AOSP17 控件令牌（数值唯一出处）', () => {
    for (const [k, v] of [
      ['--m3e-switch-track-w', '52px'], ['--m3e-switch-track-h', '32px'],
      ['--m3e-switch-thumb', '24px'], ['--m3e-switch-thumb-pressed', '28px'],
      ['--m3e-switch-state-layer', '40px'], ['--m3e-switch-icon', '16px'],
      ['--m3e-switch-travel-min', '16px'], ['--m3e-switch-travel-max', '36px'],
      ['--m3e-switch-border', '2px'],
      ['--m3e-slider-handle-w', '4px'], ['--m3e-slider-handle-pressed', '2px'],
      ['--m3e-slider-handle-h', '44px'], ['--m3e-slider-gap', '6px'],
    ]) expect(u).toContain(`${k}: ${v};`);
    // 全库零第二处定义（单一真源）
    const defs = [];
    for (const f of [HOST, 'aosp-desktop/css/base.css', 'aosp-desktop/css/desktop.css', SETTINGS]) {
      if (src(f).includes('--m3e-switch-track-w:')) defs.push(f);
    }
    expect(defs).toEqual([]);
  });

  it('宿主 .md3-switch 几何与统一层逐值相等（52×32 / 24 / 16 / 4→24）', () => {
    expect(h).toMatch(/\.md3-switch\s*\{[^}]*width:\s*52px;[^}]*height:\s*32px;/s);
    expect(h).toMatch(/\.md3-switch \.thumb\s*\{[^}]*width:\s*24px;[^}]*height:\s*24px;/s);
    expect(h).toContain('transform: translate(4px, -12px);');   // 球心 16
    expect(h).toContain('transform: translate(24px, -12px);');  // 球心 36
    expect(h).toMatch(/\.a17-thumb-icon\s*\{[^}]*width:\s*16px;[^}]*height:\s*16px;/s);
    expect(h).toContain('border: 2px solid var(--md-outline');
  });

  it('官方 Check/X path 两通道同源（JS 注入 == 统一层 mask 常量）', () => {
    const check = c.match(/check\.setAttribute\('d', '([^']+)'\)/)[1];
    const close = c.match(/close\.setAttribute\('d', '([^']+)'\)/)[1];
    const ucheck = decodeURIComponent(u.match(/--m3e-icon-check:\s*url\("([^"]+)"/)[1]);
    const uclose = decodeURIComponent(u.match(/--m3e-icon-close:\s*url\("([^"]+)"/)[1]);
    expect(ucheck).toContain(check);
    expect(uclose).toContain(close);
    expect(c).toContain("svg.setAttribute('viewBox', '0 -960 960 960')");
    // 零字符勾叉、零第二套 path
    expect(h).not.toContain("content:'✓'");
    expect(h).not.toContain("content:'✕'");
    expect(c).toContain('全库不再有任何第二套图标路径或字符');
  });

  it('DOM 契约与绑定链守恒（不替换类名）', () => {
    expect(c).toContain("root.querySelectorAll('.md3-switch')");
    expect(c).toContain("labelEl.querySelector('input[type=\"checkbox\"]')");
    expect(c).toContain("labelEl.querySelector('.thumb')");
    expect(c).toContain("labelEl.querySelector('.slider')");
    expect(c).toContain("thumb.querySelector('.a17-thumb-icon')");
    expect(h).toContain('.md3-switch .m3-state-layer');  // 星斑状态层通道
    expect(h).toContain('width: 40px');
    // settings 簇仍用宿主复合 DOM 通道
    const s = src(SETTINGS);
    expect(s).toContain('class="md3-switch"');
    expect(s).not.toContain('class="m3e-switch"');
    expect(s).toContain('window.__setSwitchChecked = setSwitchChecked;');
  });

  it('裁决全文在 BOUNDARY §5，标尺登记项已更新', () => {
    const b = src(BOUNDARY);
    expect(b).toContain('## 五、P3′ 控件实现线裁决');
    expect(b).toContain('不做类名替换');
    expect(b).toContain('勾叉保持');
    expect(b).toContain('逐值守恒比对');
    const md = src('docs/audits/settings-structure.md');
    expect(md).toContain('P3′ 已裁决');
    expect(md).not.toContain('留待 P3′ 裁决');
  });
});

describe('P4′ 自造样式清零守恒', () => {
  const s = src(SETTINGS), css = src(TWOPANE);
  const pages = readdirSync(join(ROOT, 'aosp-desktop/js/apps/settings-pages')).filter((f) => f.endsWith('.js'));
  const cluster = pages.map((f) => src(`aosp-desktop/js/apps/settings-pages/${f}`)).join('\n');

  it('全簇（29 真身 + 主文件 + 双栏 CSS）零装饰渐变 / 零裸值阴影 / 零裸 cubic-bezier', () => {
    expect(pages.length).toBe(29);
    const all = s + '\n' + cluster + '\n' + css;
    expect(all).not.toMatch(/linear-gradient\s*\(|radial-gradient\s*\(/);
    expect(all).not.toMatch(/cubic-bezier\s*\(/);
    const decls = [...all.matchAll(/box-shadow\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());
    expect(decls.filter((v) => v !== 'none' && !/^var\(--md-/.test(v))).toEqual([]);
  });

  it('退役项改为统一层令牌/真值曲线消费（零裸色值）', () => {
    expect(s).toContain('background:var(--md-primary)');
    expect(s).toContain('color:var(--md-on-primary,#fff)');
    expect(s).toContain('var(--md-easing-emphasized-decelerate)');
    expect(s).not.toContain('hsl(var(--md-h,215) 72% 45%)');
    expect(s).not.toContain('box-shadow:0 8px 32px rgba(0,0,0,.25)');
    // 两处 none 是显式退役声明，保留作纪律标记
    expect((css.match(/box-shadow:\s*none;/g) || []).length).toBe(2);
  });

  it('标尺：S6=0 达标、S2 单调守护且数值不变、基线无回退', () => {
    const d = JSON.parse(src('docs/audits/settings-structure.json'));
    const v = Object.fromEntries(d.dimensions.map((x) => [x.key, x.value]));
    expect(v.S6).toBe(0);
    expect(d.dimensions.find((x) => x.key === 'S6').status).toBe('达标');
    expect(v.S2).toBe(1004);
    expect(d.dimensions.find((x) => x.key === 'S2').status).toBe('单调守护');
    expect(v.S1).toBe(2904);
    expect(v.S3).toBe(0);
    const b = JSON.parse(src('scripts/settings-structure-baseline.json'));
    expect(v.S6).toBeLessThanOrEqual(b.values.S6);
    expect(v.S2).toBeLessThanOrEqual(b.values.S2);
  });

  it('判据精确化说明在生成脚本与复盘（非降级）', () => {
    const g = src('scripts/gen-settings-structure.mjs');
    expect(g).toContain('P4′ 判据精确化');
    expect(g).toContain('判据必须全量 readdir 覆盖整簇');
    expect(g).toContain("v !== 'none' && !/^var\\(--md-/.test(v)");
    expect(g).toContain('故由「清零目标」改为基线单调守护');
    const md = src('docs/audits/settings-structure.md');
    expect(md).toContain('等价搬迁边界下不改 DOM 契约');
  });

  it('去旧不误伤：settings-pages 真身数与页契约零变化', () => {
    expect(pages.length).toBe(29);
    expect(s).toContain('export default settingsApp;');
    expect((s.match(/^\s*title: '/gm) || []).length).toBeGreaterThanOrEqual(37);
  });
});
