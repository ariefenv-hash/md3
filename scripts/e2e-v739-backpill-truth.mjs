// §7.39 真源同步取证：七态态机 / 11 维弹簧 / 0.86 committed / Step alpha / interrupt
// 用法：MD3_CHROME=/usr/local/bin/chromium node scripts/e2e-v739-backpill-truth.mjs
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs/v739'); mkdirSync(OUT, { recursive: true });
const BASE = process.env.MD3_BASE || 'http://127.0.0.1:8081/aosp-desktop/index.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const A = (n, c, e = '') => { if (c) { pass++; console.log(`  PASS ${n}${e ? ' — ' + e : ''}`); } else { fail++; console.log(`  FAIL ${n}${e ? ' — ' + e : ''}`); } };
const browser = await chromium.launch({ headless: true, executablePath: process.env.MD3_CHROME || '/usr/local/bin/chromium' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(`${BASE}?nolock=1`, { waitUntil: 'load', timeout: 30000 });
await sleep(1500);
await page.evaluate(() => { const b = document.querySelector('.power-dialog-card button[data-act="once"]'); if (b) b.click(); });
await sleep(600);
// 边缘返回手势仅在有前台应用时接入（桌面态由壁纸菜单/分屏桥接管）
await page.evaluate(() => document.querySelector('.app-icon[data-id="settings"]')?.click());
await sleep(1200);
const dbg = () => page.evaluate(() => window.__backPillDebug ? window.__backPillDebug() : null);
const pill = () => page.evaluate(() => {
  const el = document.getElementById('backPill'), ar = document.getElementById('backPillArrow');
  if (!el) return null;
  const cs = getComputedStyle(el), b = el.getBoundingClientRect();
  return { vis: cs.visibility, op: parseFloat(cs.opacity), w: b.width, h: b.height,
    radius: cs.borderRadius, tf: cs.transform, origin: cs.transformOrigin,
    arrowOp: ar ? parseFloat(getComputedStyle(ar).opacity) : null,
    arrowTf: ar ? getComputedStyle(ar).transform : null };
});
const trace = [];
const mark = async (tag) => { const d = await dbg(); const p = await pill(); trace.push({ tag, d, p }); return { d, p }; };

// ---- 序列 1：ENTRY → ACTIVE（长停留）→ INACTIVE（回拖）→ CANCELLED ----
await page.mouse.move(4, 400); await page.mouse.down(); await sleep(40);
await page.mouse.move(14, 400); await sleep(14);
await mark('entry-early'); // 方向确认帧后首采样（ENTRY 态窗口极短）
for (let x = 22; x <= 40; x += 8) { await page.mouse.move(x, 400); await sleep(14); }
await sleep(160); // 越过 isPastThresholdToActive 时间门控
for (let x = 48; x <= 220; x += 24) { await page.mouse.move(x, 400); await sleep(14); }
await mark('active');
const activeD = (await mark('active-settled')).d;
await sleep(360); // > MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION(300)
for (let x = 200; x >= 60; x -= 24) { await page.mouse.move(x, 400); await sleep(14); }
await sleep(80);
await mark('inactive');
const inactiveD = (await dbg());
await page.mouse.up();
await sleep(900);
const cancelD = await mark('cancelled-gone');

// ---- 序列 2：快速甩入 ACTIVE 立即松手 → FLUNG → COMMITTED（<100ms entry-to-active）----
await sleep(400);
await page.mouse.move(4, 400); await page.mouse.down();
for (let x = 14; x <= 700; x += 70) { await page.mouse.move(x, 400); await sleep(4); }
await mark('fast-active');
await page.mouse.up();
const flungSamples = [];
for (let i = 0; i < 12; i++) { await sleep(30); flungSamples.push((await dbg())?.state); }
await mark('after-fast-up');
const committedP = (await mark('committed-or-gone')).p;

// ---- 序列 2b：公开 API 复现 ENTRY→FLUNG→COMMITTED→GONE 定时链（Controller ACTION_UP ENTRY 分支）----
await sleep(400);
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js');
  m.backPill.begin('EDGE_LEFT', 400);
  m.backPill.progress(20, 0);
  m.backPill.commit(); // state=ENTRY → FLUNG（Controller L295 previousXTranslation > 16 分支）
});
const apiFlung = [];
for (let i = 0; i < 12; i++) { await sleep(30); apiFlung.push((await dbg())?.state); }

// ---- 序列 3：interrupt（ACTION_CANCEL 同构）公开 API 实证；gestures.js 接线锚由单测⑭ 覆盖 ----
await sleep(500);
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js');
  m.backPill.begin('EDGE_LEFT', 400);
  m.backPill.progress(24, 0);
});
await sleep(60);
const beforeInterrupt = await dbg();
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js'); // 同源模块单例（浏览器 ESM 缓存）
  m.backPill.interrupt(); // ACTION_CANCEL 同构入口
});
await sleep(200);
const afterInterrupt = await dbg();
await page.mouse.up();

// ---- 序列 4：onActionUp 标准入口（Controller L291-350 四分支）三路径实证 ----
const apiUp = async (setup, ev) => page.evaluate(async ({ setup, ev }) => {
  const m = await import('./js/back-pill.js');
  m.backPill.begin('EDGE_LEFT', 400);
  if (setup === 'entry') m.backPill.progress(8, 0);            // 仍 ENTRY
  if (setup === 'active') {
    m.backPill.progress(8, 0);
    await new Promise(r => setTimeout(r, 140));
    m.backPill.progress(200, 0);  // 首次过阈值：记录 isPastThresholdToActive 时间
    await new Promise(r => setTimeout(r, 140));
    m.backPill.progress(220, 0); // 越过 100ms 动态延时 → ACTIVE
  }
  return m.backPill.onActionUp(ev);
}, { setup, ev });
// ④a ENTRY + flingDistance/Velocity 达标 → FLUNG（isFlungAwayFromEdge）
const upFlung = await apiUp('entry', { flingDistance: 200, flingVelocity: 900, minFlingVelocity: 380, committed: true });
const sFlung = (await dbg())?.state;
await sleep(400); // 等 FLUNG→COMMITTED→GONE 落定
// ④b ACTIVE + committed:false → CANCELLED（接线层门控，防「球收了页面没退」）
const upGated = await apiUp('active', { flingDistance: 200, flingVelocity: 900, minFlingVelocity: 380, committed: false });
const sGated = (await dbg())?.state;
await sleep(400);
// ④c ACTIVE + committed:true → COMMITTED
const upCommit = await apiUp('active', { flingDistance: 200, flingVelocity: 900, minFlingVelocity: 380, committed: true });
const sCommit = (await dbg())?.state;
trace.push({ tag: 'onActionUp', upFlung, sFlung, upGated, sGated, upCommit, sCommit });

// ---- 序列 5：触觉计数 + 取消路径宽度弹簧落定节奏（Controller L681-693 / L968-980）----
await sleep(500);
const h0 = (await dbg())?.haptics ?? 0;
// 确定性构造 ENTRY → ACTIVE → INACTIVE（真源 updateArrowStateOnMove 门控）
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js');
  const nap = (ms) => new Promise(r => setTimeout(r, ms));
  m.backPill.begin('EDGE_LEFT', 400);
  m.backPill.progress(8, 0);
  await nap(140);
  m.backPill.progress(200, 0);   // 首次过阈值
  await nap(140);
  m.backPill.progress(220, 0);   // ACTIVE（越过动态延时）
});
const hActive = (await dbg())?.haptics ?? 0;
await sleep(320); // > MIN_DURATION_ACTIVE_BEFORE_INACTIVE_ANIMATION(300)
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js');
  m.backPill.progress(170, 0);   // xDelta=-50 ≤ -32 → INACTIVE
});
const hInactive = (await dbg())?.haptics ?? 0;
const sBeforeCancel = (await dbg())?.state;
const tCancel0 = Date.now();
await page.evaluate(async () => {
  const m = await import('./js/back-pill.js');
  m.backPill.onActionUp({ flingDistance: 0, flingVelocity: 0, minFlingVelocity: 380, committed: false });
});
const cancelTrace = [];
for (let i = 0; i < 22; i++) {
  await sleep(20);
  const d = await dbg();
  cancelTrace.push({ t: Date.now() - tCancel0, state: d?.state, listeners: d?.animEndListeners, failsafe: d?.failsafe });
  if (d?.state === 'GONE' && i > 1) break;
}
const cancelGoneAt = cancelTrace[cancelTrace.length - 1].t;
const sawListener = cancelTrace.some(s => s.listeners > 0 || s.failsafe);
console.log('序列5 触觉:', { h0, hActive, hInactive, sBeforeCancel }, '取消落定:', cancelGoneAt, 'sawListener:', sawListener,
  '态:', cancelTrace.map(s => `${s.t}:${s.state}/${s.listeners}`).join(' '));
trace.push({ tag: 'haptic-cancel', h0, hActive, hInactive, sBeforeCancel, cancelGoneAt, sawListener, cancelTrace });

// ---- 序列 6：COMMITTED 非 FLUNG 的 alpha 落定链（Controller L224-230）----
await sleep(500);
await apiUp('active', { flingDistance: 200, flingVelocity: 900, minFlingVelocity: 380, committed: true });
const alphaTrace = [];
for (let i = 0; i < 20; i++) {
  await sleep(20);
  const d = await dbg();
  alphaTrace.push({ t: i * 20, state: d?.state, listeners: d?.animEndListeners, failsafe: d?.failsafe });
  if (d?.state === 'GONE') break;
}
const sawAlphaListener = alphaTrace.some(s => s.state === 'COMMITTED' && (s.listeners > 0 || s.failsafe));
console.log('序列6 alpha 链:', alphaTrace.map(s => `${s.t}:${s.state}/${s.listeners}`).join(' '));
trace.push({ tag: 'alpha-end-chain', sawAlphaListener, alphaTrace });

writeFileSync(join(OUT, 'truth-trace.json'), JSON.stringify(trace, null, 2));

const states = trace.map(t => t.d?.state);
console.log('\n===== §7.39 真源同步实跑 =====');
console.log('态序列:', states.join(' → '));
console.log('fast-up 态序列:', flungSamples.join(' → '));
console.log('API 复现态序列:', apiFlung.join(' → '));
A('T1 ENTRY 出现', states.includes('ENTRY'));
A('T2 ACTIVE 出现', states.includes('ACTIVE'));
A('T3 INACTIVE 出现（新增态实跑）', states.includes('INACTIVE') || inactiveD?.state === 'INACTIVE', `dbg=${inactiveD?.state}`);
A('T4 FLUNG→COMMITTED→GONE 定时链实跑（新增态）', apiFlung.includes('FLUNG') && apiFlung.includes('COMMITTED') && apiFlung.includes('GONE'), `seq=${apiFlung.join(',')}`);
A('T5 COMMITTED 或 GONE 收口', flungSamples.includes('COMMITTED') || flungSamples.includes('GONE'));
A('T6 CANCELLED 后回 GONE', cancelD.d?.state === 'GONE', `state=${cancelD.d?.state}`);
A('T7 active 段 triggerBack=true', activeD?.triggerBack === true, `tb=${activeD?.triggerBack}`);
A('T8 进度分母语义：activeOffset 已记录', (activeD?.previousXTranslationOnActiveOffset ?? 0) > 0, `off=${activeD?.previousXTranslationOnActiveOffset}`);
A('T9 pill 激活期圆角四分量（11 维分派可见面）', /px/.test((await pill()).radius || ''));
A('T10 transform-origin 承载 scalePivotX', /px/.test((await pill()).origin || ''), `origin=${(await pill()).origin}`);
A('T11 箭头 alpha 归一（min(aa,ba) 语义在位）', typeof (await pill()).arrowOp === 'number');
A('T12 interrupt 后 GONE 无残留（非 GONE 前置）', beforeInterrupt?.state !== 'GONE' && afterInterrupt?.state === 'GONE', `before=${beforeInterrupt?.state} after=${afterInterrupt?.state}`);
A('T14 onActionUp ENTRY flung → FLUNG + triggerBack=true', sFlung === 'FLUNG' && upFlung === true, `state=${sFlung} tb=${upFlung}`);
A('T15 onActionUp ACTIVE committed:false → CANCELLED（接线层门控）', sGated === 'CANCELLED' && upGated === false, `state=${sGated} tb=${upGated}`);
A('T16 onActionUp ACTIVE committed:true → COMMITTED', sCommit === 'COMMITTED' && upCommit === true, `state=${sCommit} tb=${upCommit}`);
A('T17 触觉：ACTIVE 激活 + INACTIVE 去激活各一次', hActive === h0 + 1 && hInactive === hActive + 1, `${h0}→${hActive}→${hInactive}`);
A('T18 取消路径登记宽度弹簧落定监听并收 GONE（非恒 350ms 硬等）', sawListener && cancelTrace[cancelTrace.length - 1].state === 'GONE', `at=${cancelGoneAt}ms listeners=${sawListener}`);
A('T19 COMMITTED 非 FLUNG 走 alpha 落定链（80ms 后登记监听）', sawAlphaListener && alphaTrace[alphaTrace.length - 1].state === 'GONE', `trace=${alphaTrace.map(s => `${s.t}:${s.state}/${s.listeners}`).join(' ')}`);
A('T13 零 pageerror', errors.length === 0, errors.join(' | ').slice(0, 200));
console.log(`\n===== §7.39: ${pass} passed, ${fail} failed =====`);
await browser.close();
process.exit(fail ? 1 : 0);
