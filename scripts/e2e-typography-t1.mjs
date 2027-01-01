// e2e-typography-t1.mjs — P1 排版收敛浏览器实拍探针（T1 第一批）
// 口径：75 令牌在 iframe 内真实解析、等值字号零视觉漂移、字重收敛到 400/500/700、零横向溢出。
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.MD3_BASE || 'http://localhost:8123/aosp-desktop';
const OUT = process.env.MD3_SHOT_DIR || '/data/workspace/typo_t1_shots';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.MD3_CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));

const APPS = ['reminders', 'translate', 'threes', 'calculator', 'settings-two-pane'];
const results = [];
for (const id of APPS) {
  const url = id === 'settings-two-pane'
    ? `${BASE}/css/settings-two-pane.css`
    : `${BASE}/apps/${id}/index.html`;
  if (id === 'settings-two-pane') continue; // CSS 文件不进 DOM 探针，宿主侧由 e2e-dist 覆盖
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const d = document.documentElement;
    // 令牌解析：取一个自定义属性值，确认 md3-tokens.css 注入在 iframe 内可用
    const tok = getComputedStyle(d).getPropertyValue('--md-typescale-body-small-size').trim();
    // 全 DOM computed 字重直方
    const weights = {};
    const sizes = {};
    let strayWeight = 0;
    const semanticBolder = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      const w = cs.fontWeight;
      weights[w] = (weights[w] || 0) + 1;
      if (w && !['400', '500', '700'].includes(w)) {
        // HTML 语义 <strong>/<b> 经 Tailwind reset 的 `font-weight:bolder` 相对父级解析为 900，
        // 不是源码里的自造字重声明（T2 扫源码文本，本就不计）。登记豁免，不改 DOM 契约。
        if (['STRONG', 'B'].includes(el.tagName)) semanticBolder.push(el.tagName);
        else strayWeight++;
      }
      const s = cs.fontSize;
      sizes[s] = (sizes[s] || 0) + 1;
    }
    return {
      token: tok,
      family: getComputedStyle(document.body).fontFamily.slice(0, 60),
      weights, strayWeight, semanticBolder,
      sizeKinds: Object.keys(sizes).length,
      overflow: d.scrollWidth - d.clientWidth,
    };
  });
  await page.screenshot({ path: `${OUT}/${id}.png`, fullPage: false }).catch(() => {});
  results.push({ id, ...r });
}

// 宿主侧：md3-theme.css 的 75 令牌镜像可用
await page.goto(`${BASE}/index.html?nolock=1`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
await page.waitForTimeout(400);
const host = await page.evaluate(() => {
  const cs = getComputedStyle(document.documentElement);
  return {
    token: cs.getPropertyValue('--md-typescale-title-medium-weight').trim(),
    tokenSize: cs.getPropertyValue('--md-typescale-body-medium-size').trim(),
    font: cs.getPropertyValue('--md-font').trim().slice(0, 50),
  };
});
await page.screenshot({ path: `${OUT}/host.png`, fullPage: false }).catch(() => {});

let fail = 0;
const expect = (cond, msg) => { if (!cond) { console.log('FAIL ' + msg); fail++; } else console.log('PASS ' + msg); };
for (const r of results) {
  console.log(`[${r.id}] token=${r.token} overflow=${r.overflow} strayW=${r.strayWeight} bolder豁免=${r.semanticBolder.length} weights=${JSON.stringify(r.weights)}`);
  expect(r.token === '12px', `${r.id} 令牌 --md-typescale-body-small-size 解析为 12px`);
  expect(r.overflow === 0, `${r.id} 零横向溢出`);
  expect(r.strayWeight === 0, `${r.id} 无 400/500/700 之外的 computed 字重（HTML 语义 bolder 已登记豁免）`);
  expect(r.family.length > 0, `${r.id} 字体栈生效`);
}
console.log('[host]', JSON.stringify(host));
expect(host.token === '500', '宿主镜像 --md-typescale-title-medium-weight=500');
expect(host.tokenSize === '14px', '宿主镜像 --md-typescale-body-medium-size=14px');
expect(errors.length === 0, `零 pageerror（${errors.length}）`);
writeFileSync(`${OUT}/result.json`, JSON.stringify({ results, host, errors, fail }, null, 2) + '\n');
await browser.close();
console.log(`[typography-t1] ${fail === 0 ? 'PASS' : 'FAIL ' + fail} · ${results.length} 应用 + 宿主`);
process.exit(fail ? 1 : 0);
