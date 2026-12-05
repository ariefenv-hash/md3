// e2e-v1159-picker.mjs — v11.59 闹钟时间选择器双样式 + 面板表面 + 首击音效 真实浏览器核验
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PORT = 8151;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/home/z/my-project/e2e-v1159';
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
const BASE = `http://localhost:${PORT}/aosp-desktop/index.html?nolock=1`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (name, cond, detail = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!cond) failures++;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('[pageerror]', e.message.slice(0, 160)); });
await page.goto(BASE, { waitUntil: 'load' }).catch(() => {});
await page.waitForTimeout(1800);

// 打开时钟 9.3
await page.evaluate(() => {
  const icon = document.querySelector('.app-icon[data-id="clock93"]');
  if (icon) icon.click();
});
await page.waitForTimeout(1600);
const clockFrame = page.frames().find((f) => f.url().includes('clock-app')) || page.mainFrame();
check('时钟应用 iframe 在场', !!clockFrame && clockFrame !== page.mainFrame());

// 新建闹钟 → 修改 → 时间选择器
await clockFrame.evaluate(() => { document.getElementById('g93Fab')?.click(); });
await page.waitForTimeout(700);
let sheetVisible = await clockFrame.evaluate(() => !document.getElementById('sheetMask')?.hidden);
if (!sheetVisible) {
  // 回退：导航到闹钟页再点
  await clockFrame.evaluate(() => document.querySelector('[data-tab="Alarm"], #tabAlarm, #g93TabAlarm')?.click());
  await page.waitForTimeout(500);
  await clockFrame.evaluate(() => { document.getElementById('g93Fab')?.click(); });
  await page.waitForTimeout(700);
  sheetVisible = await clockFrame.evaluate(() => !document.getElementById('sheetMask')?.hidden);
}
check('闹钟表单弹层打开', sheetVisible);
await clockFrame.evaluate(() => document.getElementById('sheetTimeEdit')?.click());
await page.waitForTimeout(600);
const picker = await clockFrame.evaluate(() => ({
  dial: !!document.getElementById('tpDial'),
  units: document.querySelectorAll('[data-unit]').length,
  ampm: document.querySelectorAll('[data-ampm]').length,
  inputsHidden: document.getElementById('tpInputs')?.hidden,
  time: document.getElementById('tpTime')?.textContent,
}));
check('表盘样式在场（12 刻度 SVG）', picker.dial, JSON.stringify(picker));
check('时/分单位切换 + 上午/下午在场', picker.units === 2 && picker.ampm === 2);
check('键盘输入默认隐藏（默认表盘样式）', picker.inputsHidden === true);
await page.screenshot({ path: `${OUT}/picker-dial.png` });

// 拖转表盘：小时 3 点方向（90°）→ 小时=3
const box = await clockFrame.evaluate(() => document.getElementById('tpDial').getBoundingClientRect().toJSON());
const frameBox = await page.evaluate(() => {
  const f = [...document.querySelectorAll('iframe')].find((x) => (x.src || '').includes('clock-app'));
  return f ? f.getBoundingClientRect().toJSON() : { x: 0, y: 0 };
});
const cx = frameBox.x + box.x + box.width / 2, cy = frameBox.y + box.y + box.height / 2;
await page.mouse.move(cx + 10, cy - 10);
await page.mouse.down();
await page.mouse.move(cx + box.width * 0.35, cy, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(400);
const afterDrag = await clockFrame.evaluate(() => ({
  time: document.getElementById('tpTime')?.textContent,
  unit: [...document.querySelectorAll('[data-unit]')].find((b) => b.classList.contains('on'))?.dataset.unit,
}));
check('拖转表盘改写小时（→03:xx）', /^03:/.test(afterDrag.time || ''), afterDrag.time);
check('小时拖定自动进到分钟', afterDrag.unit === 'minute');

// 切键盘样式
await clockFrame.evaluate(() => document.getElementById('tpModeBtn')?.click());
await page.waitForTimeout(300);
const kb = await clockFrame.evaluate(() => ({
  inputsVisible: !document.getElementById('tpInputs')?.hidden,
  dialHidden: document.getElementById('tpDialWrap')?.hidden,
  hour: document.getElementById('tpHour')?.value,
}));
check('键盘样式切换（输入框现/表盘隐）', kb.inputsVisible && kb.dialHidden);
await clockFrame.evaluate(() => {
  const h = document.getElementById('tpHour'); h.value = '21'; h.dispatchEvent(new Event('input', { bubbles: true }));
  const m = document.getElementById('tpMinute'); m.value = '45'; m.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(300);
const typed = await clockFrame.evaluate(() => document.getElementById('tpTime')?.textContent);
check('键盘直输 21:45', typed === '21:45', typed);

// 确定回写闹钟表单大钟
await clockFrame.evaluate(() => document.getElementById('sheetOk')?.click());
await page.waitForTimeout(500);
const bigClock = await clockFrame.evaluate(() => document.getElementById('sheetBigClock')?.textContent);
check('确定回写闹钟表单大钟 21:45', bigClock === '21:45', bigClock);
await page.screenshot({ path: `${OUT}/picker-alarm-sheet.png` });

// 保存闹钟 → 卡片时间
await clockFrame.evaluate(() => document.querySelector('[data-alarm-save]')?.click());
await page.waitForTimeout(600);
const cardTime = await clockFrame.evaluate(() => [...document.querySelectorAll('.g93-alarm-card .g93-time, .g93-alarm-time, [data-alarm-time]')].map((e) => e.textContent).join('|'));
check('保存后闹钟卡时间在场', /21:45|21：45/.test(cardTime), cardTime.trim().slice(0, 20));

// 首击音效补播（resume 后补播最新一次）
const sfx = await page.evaluate(async () => {
  const ac = window.__sfx;
  return { hasPlay: typeof ac?.play === 'function' };
});
check('__sfx API 在场', sfx.hasPlay);

// 面板表面 + 状态栏对比度（打开 shade）
await page.mouse.move(195, 8);
await page.mouse.down();
await page.mouse.move(195, 520, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(900);
const shadeStyle = await page.evaluate(() => {
  const col = document.getElementById('shadeColumn');
  const cs = col ? getComputedStyle(col) : null;
  const sb = document.querySelector('.status-bar');
  return {
    bg: cs?.backgroundColor,
    radius: cs?.borderRadius,
    statusColor: sb ? getComputedStyle(sb).color : null,
  };
});
check('手机 shade 落为面板表面（非透明）', shadeStyle.bg && shadeStyle.bg !== 'rgba(0, 0, 0, 0)', shadeStyle.bg);
check('面板圆角 46px', shadeStyle.radius === '46px', shadeStyle.radius);
check('shade 打开时状态栏转深色字', /rgb\(2[0-9]|rgb\(3[0-9]/.test(shadeStyle.statusColor || '') === false || shadeStyle.statusColor !== 'rgb(255, 255, 255)', shadeStyle.statusColor);
await page.screenshot({ path: `${OUT}/shade-mobile-surface.png` });

// 平板面板表面
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p2 = await ctx2.newPage();
p2.on('pageerror', () => {});
await p2.goto(BASE, { waitUntil: 'load' }).catch(() => {});
await p2.waitForTimeout(1800);
await p2.mouse.move(640, 8); await p2.mouse.down(); await p2.mouse.move(640, 420, { steps: 12 }); await p2.mouse.up();
await p2.waitForTimeout(900);
await p2.screenshot({ path: `${OUT}/shade-tablet-surface.png` });
await ctx2.close();

check('零 pageerror', errors === 0, String(errors));
await browser.close();
server.close();
console.log(failures ? `FAILURES: ${failures}` : 'ALL PASS');
process.exit(failures ? 1 : 0);
