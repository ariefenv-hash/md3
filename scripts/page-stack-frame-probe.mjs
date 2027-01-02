// e2e-page-stack-frames.mjs — §7.49 用户裁决 2=C：设置页首开逐帧实证（零改动、只出数据）
// 口径：rAF 逐帧间隔 + longtask + CDP CPU profile 自耗时归因，
//   判定「page-stack 全量 innerHTML 重建 + 内联脚本求值」是不是首开卡顿主因。
//   不改任何源码、不改任何阈值；AOSP17 r1 基准不变。
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.MD3_BASE || 'http://127.0.0.1:8123/aosp-desktop';
const OUT = process.env.MD3_FRAME_DIR || '/data/workspace/page_stack_frames';
const WINDOW_MS = +(process.env.MD3_FRAME_WINDOW || 1600);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.MD3_CHROME || '/usr/local/bin/chromium',
  args: ['--no-sandbox'],
});
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));

// 帧记录器：只观测，不改 rAF 行为；longtask 走 PerformanceObserver
await page.addInitScript(() => {
  window.__frameLog = [];
  window.__longTasks = [];
  const _rAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => _rAF((t) => {
    const L = window.__frameLog;
    L.push({ t, dt: L.length ? +(t - L[L.length - 1].t).toFixed(2) : 0 });
    return cb(t);
  });
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__longTasks.push({ start: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1) });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) { /* 观测能力缺失不算失败，profile 仍在 */ }
});

await page.goto(`${BASE}/index.html?nolock=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(1200);
const icon = page.locator('.app-icon', { hasText: '设置' }).first();
const iconCount = await page.locator('.app-icon').count();
const iconOk = await icon.count() > 0;

const cdp = await ctx.newCDPSession(page);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
// 同窗口并行抓 devtools.timeline：区分 ParseHTML(innerHTML) / EvaluateScript(内联脚本激活)
// 与 UpdateLayoutTree/Layout/Paint 的耗时，避免把 (program) 笼统归给 page-stack。
await cdp.send('Tracing.start', {
  categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8',
  transferMode: 'ReturnAsStream',
});
const traceDone = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
await cdp.send('Profiler.start');
const t0 = Date.now();
// Profiler.startTime 用 TimeTicks(µs)，performance.now() 用页面时基(ms)，两者差常量偏移；
// start 后立刻取一次探针值求偏移，误差 = 该次 CDP 往返（透明登记在结果里）。
const tProbe = await page.evaluate(() => performance.now());
const probeRttMs = Date.now() - t0;
// 点击前的页面时基（ms），用于把帧 / longtask / CPU 样本精确切到「点击之后」窗口
const tClick = await page.evaluate(() => performance.now());
if (iconOk) await icon.click({ timeout: 10000 }).catch(() => {});
await page.waitForTimeout(WINDOW_MS);
const { profile } = await cdp.send('Profiler.stop');
await cdp.send('Tracing.end');
const { stream } = await traceDone;
let traceText = '';
for (;;) {
  const r = await cdp.send('IO.read', { handle: stream });
  traceText += r.base64Encoded ? Buffer.from(r.data, 'base64').toString('utf8') : r.data;
  if (r.eof) break;
}
await cdp.send('IO.close', { handle: stream });
const elapsed = Date.now() - t0;
const offsetUs = profile.startTime - tProbe * 1000;

// 帧日志与 longtask 只取点击之后的窗口（加载期长任务不算首开卡顿）
const raw = await page.evaluate(() => ({ frames: window.__frameLog, longTasks: window.__longTasks }));
const winFrames = raw.frames.filter((f) => f.t >= tClick && f.t <= tClick + WINDOW_MS + 200);
const winLongTasks = raw.longTasks.filter((x) => x.start >= tClick && x.start <= tClick + WINDOW_MS + 200);
const jank32 = winFrames.filter((f) => f.dt > 32);
const jank50 = winFrames.filter((f) => f.dt > 50);
const maxFrame = winFrames.reduce((a, f) => (f.dt > a.dt ? f : a), { t: 0, dt: 0 });

// CPU profile 自耗时归因：Profiler.startTime/endTime 为 µs、与 performance.now() 同基准，
// 按累加 timeDeltas 得到每样本绝对时刻，只留点击后窗口，避免把加载期 (program) 算进来。
const nodeById = new Map(profile.nodes.map((n) => [n.id, n]));
const self = new Map();
let totalUs = 0, cum = profile.startTime, kept = 0;
const tClickUs = tClick * 1000 + offsetUs;
for (let i = 0; i < profile.samples.length; i++) {
  const us = profile.timeDeltas[i] || 0;
  cum += us;
  if (cum < tClickUs || cum > tClickUs + (WINDOW_MS + 200) * 1000) continue;
  totalUs += us; kept++;
  const id = profile.samples[i];
  self.set(id, (self.get(id) || 0) + us);
}
const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([id, us]) => {
  const n = nodeById.get(id);
  const cf = n?.callFrame || {};
  return {
    fn: cf.functionName || '(anonymous)',
    url: (cf.url || '').replace(/^https?:\/\/[^/]+/, '').slice(-90),
    line: cf.lineNumber,
    ms: +(us / 1000).toFixed(2),
    pct: +((100 * us) / (totalUs || 1)).toFixed(2),
  };
});
const pick = (re) => top.filter((x) => re.test(x.fn) || re.test(x.url));
const stackFn = pick(/ensureAppInstance|reactivateScripts|activatePageScripts|renderPageStack|deferAppInstanceBuild|page-stack/);
const program = pick(/^\(program\)$|^\(idle\)$|^\(garbage collector\)$|^\(root\)$/);
const settingsFn = pick(/settings|app-window|spring|animation-presets/);
const stackMs = +(stackFn.reduce((a, x) => a + x.ms, 0)).toFixed(2);
const programMs = +(program.reduce((a, x) => a + x.ms, 0)).toFixed(2);
const settingsMs = +(settingsFn.reduce((a, x) => a + x.ms, 0)).toFixed(2);

// tracing 事件：ts/dur 单位 µs，与 Profiler 同为 TimeTicks 时基 → 复用 offsetUs 切窗
let traceEvents = [];
try { traceEvents = JSON.parse(traceText).traceEvents.filter((e) => e.ph === 'X' && e.dur > 0); }
catch (e) { /* trace 解析失败不影响主口径，留空并登记 */ }
const winEvents = traceEvents.filter((e) => e.ts >= tClick * 1000 + offsetUs && e.ts <= tClick * 1000 + offsetUs + (WINDOW_MS + 200) * 1000);
const byName = {};
for (const e of winEvents) {
  const g = (byName[e.name] ||= { count: 0, ms: 0, maxMs: 0 });
  g.count++; g.ms += e.dur / 1000; g.maxMs = Math.max(g.maxMs, e.dur / 1000);
}
for (const k of Object.keys(byName)) { byName[k].ms = +byName[k].ms.toFixed(2); byName[k].maxMs = +byName[k].maxMs.toFixed(2); }
const timelineGroups = Object.entries(byName).sort((a, b) => b[1].ms - a[1].ms).slice(0, 18)
  .map(([name, g]) => ({ name, ...g }));
const topRunTasks = winEvents.filter((e) => e.name === 'RunTask')
  .sort((a, b) => b.dur - a.dur).slice(0, 5)
  .map((e) => ({ startMs: +((e.ts - tClick * 1000 - offsetUs) / 1000).toFixed(1), durMs: +(e.dur / 1000).toFixed(1) }));
// 关键归因组（同名事件含嵌套，只作分布不改相加口径）
const keyGroup = (re) => +(timelineGroups.filter((x) => re.test(x.name)).reduce((a, x) => a + x.ms, 0)).toFixed(2);
const traceAttribution = {
  parseHtmlMs: keyGroup(/^ParseHTML$/),
  evalScriptMs: keyGroup(/^(EvaluateScript|FunctionCall|v8\.evaluateModule|v8\.compile|CompileScript)$/),
  styleLayoutMs: keyGroup(/^(UpdateLayoutTree|Layout|RecalculateStyles|Paint|CompositeLayers|PrePaint)$/),
  totalTraceEvents: winEvents.length,
};

const result = {
  base: BASE, windowMs: WINDOW_MS, elapsed, iconCount, iconOk,
  timelineGroups, topRunTasks, traceAttribution,
  frames: winFrames.length, jank32: jank32.length, jank50: jank50.length,
  maxFrameMs: maxFrame.dt, longTasks: winLongTasks,
  frameTail: winFrames.slice(-40),
  tClick: +tClick.toFixed(1), tProbe: +tProbe.toFixed(1), profileStartTime: profile.startTime,
  clockOffsetUs: +offsetUs.toFixed(0), probeRttMs,
  profile: { samples: kept, allSamples: profile.samples.length, totalMs: +(totalUs / 1000).toFixed(2), top },
  attribution: { stackMs, programMs, settingsMs, stackFn, program, settingsFn },
  errors,
};
writeFileSync(`${OUT}/result.json`, JSON.stringify(result, null, 2) + '\n');

let fail = 0;
const expect = (c, m) => { if (!c) { console.log('FAIL ' + m); fail++; } else console.log('PASS ' + m); };
console.log(`[frames] icon=${iconCount}/${iconOk} tClick=${tClick.toFixed(1)} frames=${winFrames.length} jank>32=${jank32.length} jank>50=${jank50.length} max=${maxFrame.dt}ms longtask=${winLongTasks.length}`);
console.log(`[profile] samples=${result.profile.samples} total=${result.profile.totalMs}ms stack=${stackMs}ms program=${programMs}ms settings/app-window=${settingsMs}ms`);
for (const x of top.slice(0, 12)) console.log(`  ${x.pct}%  ${x.ms}ms  ${x.fn}  ${x.url}`);
for (const x of winLongTasks) console.log(`  longtask start=${x.start} dur=${x.dur}ms`);
expect(iconOk, '设置图标在场且点击成功');
expect(winFrames.length > 20, '窗口内 rAF 帧序列可采集');
console.log(`[timeline] events=${traceAttribution.totalTraceEvents} ParseHTML=${traceAttribution.parseHtmlMs}ms EvalScript=${traceAttribution.evalScriptMs}ms StyleLayout=${traceAttribution.styleLayoutMs}ms`);
for (const x of timelineGroups.slice(0, 10)) console.log(`  ${x.name} count=${x.count} ms=${x.ms} max=${x.maxMs}`);
for (const x of topRunTasks) console.log(`  RunTask +${x.startMs}ms dur=${x.durMs}ms`);
expect(result.profile.samples > 50, 'CPU profile 采样充分');
expect(traceAttribution.totalTraceEvents > 20, 'timeline 事件窗口可采集');
expect(errors.length === 0, `零 pageerror（${errors.length}）`);
await browser.close();
console.log(`[page-stack-frames] ${fail === 0 ? 'PASS' : 'FAIL ' + fail} · 数据与归因见 ${OUT}/result.json`);
process.exit(fail ? 1 : 0);
