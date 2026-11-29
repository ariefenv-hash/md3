// ==================== e2e-clock93-ring.mjs — v11.54 响铃执行层 真实浏览器核验 ====================
// 流程（单实例串行，Playwright 390×844）：
//   ① forceRing 钩 → 全屏响铃层在场（大时间/标签/延后/停止按钮，深底层压 sheet）
//   ② 贪睡执行：点「延后」→ 层收起 + snoozed 入册（snoozeCount=1，atMs=now+snooze 分钟）
//   ③ 关闭执行：点「停止」→ 层收起 + ringing() 归空
//   ④ 真实触发链：注入「当分钟到点」单次闹钟 → 等 sec 门 → ringing() 在场 → 停止
//      → 单次闹钟（days===0）按 DISMISS 语义停用（enabled=false 落存档）
//   ⑤ 计时器到期翻转（时间到 文案）零 pageerror
// 用法：node scripts/e2e-clock93-ring.mjs [--port 8123]
// 退出码：0 = 全绿；1 = 任何断言失败
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d; };
const PORT = argOf('--port', 8123);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/home/z/my-project/e2e-clock93-ring';
mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let fp = path.join(ROOT, url);
  if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  if (!existsSync(fp) || fp.endsWith('/')) fp = path.join(fp, 'index.html');
  if (!existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
  res.end(readFileSync(fp));
});
await new Promise((r) => server.listen(PORT, r));

const BASE = `http://localhost:${PORT}/ios-desktop/index.html?nolock=1`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);
let failures = 0;
const check = (name, cond, detail = '') => {
  log(`${cond ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!cond) failures++;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; log('[pageerror]', e.message.slice(0, 200)); });
await page.goto(BASE, { waitUntil: 'load' }).catch(() => {});
await page.waitForTimeout(1800);

// 打开时钟 9.3
await page.evaluate(() => {
  const icon = document.querySelector('.app-icon[data-id="clock93"]');
  if (icon) icon.dispatchEvent(new PointerEvent('click', { bubbles: true }));
});
await sleep(1800);
const w93 = () => page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return fr ? !!fr.contentWindow.__clock93 : false;
});
check('时钟 9.3 iframe + 观测面在场', await w93());

// ① forceRing → 响铃层在场
const ring1 = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow;
  w.__clock93.forceRing('e2e1');
  const d = w.document;
  const layer = d.getElementById('g93RingLayer');
  const now = new Date();
  const expectTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return {
    visible: !layer.hidden,
    time: d.getElementById('g93RingTime').textContent,
    expectTime,
    label: d.getElementById('g93RingLabel').textContent,
    snoozeBtn: d.getElementById('g93RingSnooze').textContent,
    dismissBtn: d.getElementById('g93RingDismiss').textContent,
    ringing: w.__clock93.ringing(),
  };
});
check('响铃层在场（forceRing）', ring1.visible && !!ring1.ringing, JSON.stringify(ring1.ringing));
check('响铃大时间=当前 HH:MM', ring1.time === ring1.expectTime, `${ring1.time} vs ${ring1.expectTime}`);
check('文案逐字：延后/停止', ring1.snoozeBtn === '延后' && ring1.dismissBtn === '停止', `${ring1.snoozeBtn}/${ring1.dismissBtn}`);
check('测试闹钟标签落层', ring1.label === '响铃测试', ring1.label);
await page.screenshot({ path: `${OUT}/01-ring.png` });

// ② 贪睡执行
const snooze1 = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow, d = w.document;
  const before = Date.now();
  d.getElementById('g93RingSnooze').click();
  const s = w.__clock93.snoozed();
  return {
    hidden: d.getElementById('g93RingLayer').hidden,
    count: s.length,
    snoozeCount: s[0] && s[0].snoozeCount,
    deltaMin: s[0] ? Math.round((s[0].atMs - before) / 60000) : -1,
    ringing: w.__clock93.ringing(),
  };
});
check('贪睡：层收起 + ringing 归空', snooze1.hidden && snooze1.ringing === null);
check('贪睡入册：1 条 / snoozeCount=1 / 延后 10 分钟（SettingsDAO 缺省）', snooze1.count === 1 && snooze1.snoozeCount === 1 && snooze1.deltaMin === 10, JSON.stringify(snooze1));

// ③ 关闭执行（再触发 → 停止）
const dismiss1 = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow, d = w.document;
  w.__clock93.forceRing('e2e1');
  d.getElementById('g93RingDismiss').click();
  return { hidden: d.getElementById('g93RingLayer').hidden, ringing: w.__clock93.ringing() };
});
check('停止：层收起 + ringing 归空', dismiss1.hidden && dismiss1.ringing === null);

// ④ 真实触发链：注入当分钟单次闹钟 → sec 门触发 → 停止 → days===0 停用
const fired = await page.evaluate(() => new Promise((res) => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow, d = w.document;
  const C = w.__clock93.core;
  // 闹钟粒度=分钟：目标取下分钟 :00（isAlarmDueAt 触发窗 = 目标秒界后 1.1s 内的 tick），
  // 等待上限 70s 覆盖最坏 62s 相位
  const due = new Date(Date.now() + 61000);
  const a = C.makeAlarm({ id: 'e2e-due', h: due.getHours(), m: due.getMinutes(), days: 0, label: '当秒闹钟' });
  w.__clock93.state.alarms.push(a);
  const t0 = Date.now();
  const poll = () => {
    const r = w.__clock93.ringing();
    if (r && r.alarmId === 'e2e-due') {
      res({ fired: true, hidden: d.getElementById('g93RingLayer').hidden, elapsed: Date.now() - t0 });
      return;
    }
    if (Date.now() - t0 > 70000) { res({ fired: false }); return; }
    setTimeout(poll, 250);
  };
  poll();
}));
check('真实触发链：当秒闹钟进响铃层', fired.fired, `waited=${fired.elapsed}ms`);
const afterDismiss = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow, d = w.document;
  d.getElementById('g93RingDismiss').click();
  const a = w.__clock93.state.alarms.find((x) => x.id === 'e2e-due');
  const ls = fr.contentWindow.localStorage.getItem('ios-desktop:clock93-v1') || '';
  return { hidden: d.getElementById('g93RingLayer').hidden, enabled: a && a.enabled, lsOff: ls.includes('"enabled":false') };
});
check('单次闹钟 DISMISS 语义停用（enabled=false 落存档）', afterDismiss.hidden && afterDismiss.enabled === false && afterDismiss.lsOff, JSON.stringify(afterDismiss));
await page.screenshot({ path: `${OUT}/02-after-dismiss.png` });

// ⑤ 计时器到期翻转（时间到）零 pageerror
const timerFlip = await page.evaluate(() => new Promise((res) => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow, d = w.document;
  w.__clock93.selectTab('Timer', { silent: true });
  w.__clock93.keypad('5'); // digitsToSeconds('5') = 5 秒
  w.__clock93.startTimer();
  // 9.3 语义：startTimer 建 RESET 态卡片，由卡片启动钮点火（Timer.java 五态）
  const toggle = d.querySelector('.g93-timer-card [data-timer-toggle]');
  if (toggle) toggle.click();
  const t0 = Date.now();
  const poll = () => {
    const card = d.querySelector('.g93-timer-card');
    const expired = card && card.textContent.includes('时间到');
    if (expired) { res({ flipped: true, waited: Date.now() - t0 }); return; }
    if (Date.now() - t0 > 7000) { res({ flipped: false }); return; }
    setTimeout(poll, 250);
  };
  poll();
}));
check('计时器 5 秒到期翻转（时间到）', timerFlip.flipped, `waited=${timerFlip.waited}ms`);

check('零 pageerror', errors === 0, `errors=${errors}`);

await browser.close();
server.close();
log(failures === 0 ? '\nALL PASS ✅' : `\n${failures} FAILURES ❌`);
process.exit(failures === 0 ? 0 : 1);
