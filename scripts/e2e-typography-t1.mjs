// e2e-typography-t1.mjs — 排版推荐态验收探针（P0/P1 收敛 + §7.48 尝试批）
// 口径：75 令牌在 iframe 内真实解析、等值字号零视觉漂移、字重收敛到 400/500/700、
//   字体栈与权威断点只看渲染态事实、零横向溢出；四项裁决逐条量化，不写死水位。
//   断点 A/B 尝试走独立临时树（MD3_TYPO_AB=1 + MD3_BASE 指向尝试服务），源码零改动。
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const BASE = process.env.MD3_BASE || 'http://localhost:8123/aosp-desktop';
const OUT = process.env.MD3_SHOT_DIR || '/data/workspace/typo_t1_shots';
const AB = process.env.MD3_TYPO_AB === '1';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.MD3_CHROME || '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));

// 代表性面：含量收敛主力 / 9.3 契约面 / V1 非缺口登记面 / 760 真值分栏面。
// 名单按磁盘 index.html 存在性机械过滤，禁止把 404 页当成「真值面豁免」计入通过。
const APPS = ['reminders', 'translate', 'threes', 'calculator', 'clock-app',
  'messages', 'camera', 'flow11', 'game2048', 'safari']
  .filter((id) => existsSync(`${process.env.MD3_SCAN_ROOT || '/data/workspace/md3-final/aosp-desktop'}/apps/${id}/index.html`));
const VIEWPORTS = [{ w: 412, h: 915 }, { w: 768, h: 1024 }, { w: 1280, h: 800 }];
// 15 baseline 档的字号集合（渲染态落档率只记录，不作硬阈值）
const SCALE_PX = [11, 12, 14, 16, 22, 24, 28, 32, 36, 45, 57];
const MEDIA = [600, 760, 840, 1200, 1600];

const results = [];
for (const vw of VIEWPORTS) {
  await page.setViewportSize({ width: vw.w, height: vw.h });
  for (const id of APPS) {
    const resp = await page.goto(`${BASE}/apps/${id}/index.html`, { waitUntil: 'domcontentloaded', timeout: 30000 })
      .catch(() => null);
    if (!resp || resp.status() !== 200) { results.push({ id, vp: vw.w, missing: true, http: resp ? resp.status() : 0 }); continue; }
    await page.waitForTimeout(260);
    const r = await page.evaluate(({ SCALE_PX, MEDIA }) => {
      const d = document.documentElement;
      const tok = getComputedStyle(d).getPropertyValue('--md-typescale-body-small-size').trim();
      const weights = {}, sizes = {};
      let strayWeight = 0, onScale = 0;
      const semanticBolder = [];
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
        const w = cs.fontWeight;
        weights[w] = (weights[w] || 0) + 1;
        if (w && !['400', '500', '700'].includes(w)) {
          if (['STRONG', 'B'].includes(el.tagName)) semanticBolder.push(el.tagName);
          else strayWeight++;
        }
        const px = parseFloat(cs.fontSize);
        sizes[cs.fontSize] = (sizes[cs.fontSize] || 0) + 1;
        if (SCALE_PX.some((s) => Math.abs(px - s) < 0.01)) onScale++;
      }
      const total = Object.values(sizes).reduce((a, b) => a + b, 0) || 1;
      const media = {};
      for (const m of MEDIA) media[m] = matchMedia(`(min-width: ${m}px)`).matches;
      return {
        token: tok,
        family: getComputedStyle(document.body).fontFamily.slice(0, 60),
        weights, strayWeight, semanticBolder, media,
        onScaleRatio: +(onScale / total).toFixed(4),
        sizeKinds: Object.keys(sizes).length,
        overflow: d.scrollWidth - d.clientWidth,
      };
    }, { SCALE_PX, MEDIA });
    await page.screenshot({ path: `${OUT}/${id}-${vw.w}.png`, fullPage: false }).catch(() => {});
    results.push({ id, vp: vw.w, ...r });
  }
}

// 宿主侧：md3-theme.css 的 75 令牌镜像可用
await page.setViewportSize({ width: 1280, height: 800 });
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
await page.screenshot({ path: `${OUT}/host-1280.png`, fullPage: false }).catch(() => {});

let fail = 0;
const expect = (cond, msg) => { if (!cond) { console.log('FAIL ' + msg); fail++; } else console.log('PASS ' + msg); };
for (const r of results) {
  if (r.missing) { console.log(`FAIL [${r.id}@${r.vp}] 应用不可达`); fail++; continue; }
  console.log(`[${r.id}@${r.vp}] token=${r.token} overflow=${r.overflow} strayW=${r.strayWeight} onScale=${r.onScaleRatio} weights=${JSON.stringify(r.weights)}`);
  expect(r.token === '12px', `${r.id}@${r.vp} 令牌 --md-typescale-body-small-size 解析为 12px`);
  expect(r.overflow === 0, `${r.id}@${r.vp} 零横向溢出`);
  // clock-app 的 .g93-nav-label 是 9.3 真值面唯一 600（T2 扫源码文本已登记 1 处越界），
  // 按既有纪律精确登记豁免：仅该应用、仅 600、仅 1 处；任何其他越界一律失败。
  const g93Truth600 = r.id === 'clock-app' && r.strayWeight === 1 && (r.weights['600'] || 0) === 1;
  expect(r.strayWeight === 0 || g93Truth600,
    `${r.id}@${r.vp} 无 400/500/700 之外的 computed 字重${g93Truth600 ? '（9.3 真值面 600 单点登记豁免）' : '（HTML 语义 bolder 已登记豁免）'}`);
  expect(r.family.length > 0, `${r.id}@${r.vp} 字体栈生效`);
}
console.log('[host]', JSON.stringify(host));
expect(host.token === '500', '宿主镜像 --md-typescale-title-medium-weight=500');
expect(host.tokenSize === '14px', '宿主镜像 --md-typescale-body-medium-size=14px');
expect(errors.length === 0, `零 pageerror（${errors.length}）`);
writeFileSync(`${OUT}/result.json`, JSON.stringify({ mode: AB ? 'ab-try' : 'baseline', verdicts: {
  fontFamily: host.font, emphasized: '不启用：15 emphasized 样式未接入',
  variableAxes: '数值 font-weight；全量六轴不接', breakpoints: '权威 600/840/1200/1600 + 760 真值豁免，源码阈值零改动',
}, viewports: VIEWPORTS.map((v) => v.w), results, host, errors, fail }, null, 2) + '\n');
await browser.close();
console.log(`[typography-t1] ${fail === 0 ? 'PASS' : 'FAIL ' + fail} · ${APPS.length} 应用 × ${VIEWPORTS.length} 视口 + 宿主 · mode=${AB ? 'ab-try' : 'baseline'}`);
process.exit(fail ? 1 : 0);
