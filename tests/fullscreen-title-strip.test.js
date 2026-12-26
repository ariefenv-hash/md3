// ==================== fullscreen-title-strip.test.js — §7.31 全屏裁决守护 ====================
// 口径：名字全部撤（宿主 + iframe 应用名），宿主顶栏零占位、应用内容从状态栏下沿直铺；
//       小窗入口右上悬浮、平常隐藏、首次打开显示一下、长按 1s 唤出并延长。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const css = read('aosp-desktop/css/app-window.css');
const html = read('aosp-desktop/index.html');
const main = read('aosp-desktop/js/main.js');
const split = read('aosp-desktop/css/split-screen.css');
const pageStack = read('aosp-desktop/js/page-stack.js');
const dom = read('aosp-desktop/js/dom.js');

describe('§7.31 · 宿主顶栏零占位与全屏几何', () => {
  it('.app-header 高度归零、让位改状态栏实测令牌', () => {
    expect(css).toMatch(/\.app-header \{\s*\n\s*margin-top: var\(--md-status-bar-height, 42px\);\s*\n\s*height: 0;/);
    expect(css).not.toContain('margin-top: max(38px');
    expect(css).not.toContain('height: 52px;\n  display: flex;');
  });
  it('.app-body 从状态栏下沿直铺到底（旧 90px 叠加带退役）', () => {
    expect(css).toContain('height: calc(100% - var(--md-status-bar-height, 42px));');
    expect(css).not.toContain('calc(100% - max(90px');
  });
  it('名字与宿主返回键隐去，但元素与既有接线锚零删除', () => {
    expect(css).toContain('#appTitle, .back-btn { display: none !important; }');
    expect(html).toContain('id="appTitle"');
    expect(html).toContain('id="backBtn"');
    expect(main).toContain("dom.backBtn.addEventListener('click'");
    expect(pageStack).toContain('dom.appTitle.textContent = state.currentApp.name;');
  });
  it('分屏 48px 真顶栏覆写保持独立车道（零误伤）', () => {
    expect(split).toContain('.split-pane .app-header {');
    expect(split).toContain('height: 48px;');
    expect(split).toContain('.split-pane .app-body {');
  });
});

describe('§7.31 · 小窗入口：右上悬浮 / 平常隐藏 / 长按 1s / 首次显示 / 延长', () => {
  it('按钮 fixed 右上、opacity 0、pointer-events none，靠 is-visible 唤出', () => {
    expect(css).toMatch(/\.mini-entrance-btn \{\s*\n\s*position: fixed;/);
    expect(css).toContain('top: calc(var(--md-status-bar-height, 42px) + 10px);');
    expect(css).toContain('opacity: 0;');
    expect(css).toContain('pointer-events: none;');
    expect(css).toContain('.mini-entrance-btn.is-visible {');
    expect(css).toContain('opacity: 0.92;');
  });
  it('长按热区在场、零可见面', () => {
    expect(html).toContain('id="miniLongPressZone"');
    expect(css).toContain('.mini-longpress-zone {');
    expect(css).toContain('background: transparent;');
  });
  it('三条时长真值与状态机函数齐备（1000 / 2600 / 5000）', () => {
    expect(main).toContain('const MINI_LONGPRESS_MS = 1000;');
    expect(main).toContain('const MINI_FIRST_SHOW_MS = 2600;');
    expect(main).toContain('const MINI_LONG_SHOW_MS = 5000;');
    expect(main).toContain('function showMiniEntrance(ms)');
    expect(main).toContain('function hideMiniEntrance()');
    expect(main).toContain("btn.classList.add('is-visible')");
    expect(main).toContain("btn.classList.remove('is-visible')");
  });
  it('首次打开显示一下、长按唤出延长、关闭即隐、点击进小窗', () => {
    expect(main).toContain("document.addEventListener('app-page-active'");
    expect(main).toContain('showMiniEntrance(MINI_FIRST_SHOW_MS)');
    expect(main).toContain("document.addEventListener('app-window-closed', hideMiniEntrance)");
    expect(main).toContain('showMiniEntrance(MINI_LONG_SHOW_MS)');
    expect(main).toContain("window.__miniWindowOpen(state.currentApp.id, null)");
  });
  it('宿主热区 / native / iframe 三条长按通道同源 1000ms 结算', () => {
    expect(main).toContain("miniZone.addEventListener('pointerdown', armMiniLongPress)");
    expect(main).toContain('armMiniLongPress()');
    expect(main).toContain("e.data.type === 'md3-mini-longpress'");
    expect(main).toContain("postMessage({ type: 'md3-mini-longpress' }, '*')");
    expect(main).toContain('}, 1000);');
  });
  it('既有 v7.53 锚零漂移', () => {
    expect(html).toContain('id="miniWindowBtn"');
    expect(main).toContain('dom.miniWindowBtn');
    expect(dom).toContain("dom.miniWindowBtn       = document.getElementById('miniWindowBtn');");
  });
});

describe('§7.31 · iframe 注入层：名字全撤但不误伤', () => {
  it('per-document 幂等 style 注入在盘', () => {
    expect(main).toContain('iDoc.__md3TitleStripInjected');
    expect(main).toContain("strip.setAttribute('data-md3-title-strip', '1')");
    expect(main).toContain('(iDoc.head || iDoc.documentElement).appendChild(strip)');
  });
  it('应用名精确选择器覆盖 36 应用形态', () => {
    for (const sel of ['#g93Title', '.app-bar__title', '.top-bar .title', '.top-bar-title',
                       '.py-title', '.app-title', '.title-box', '.brand', '.app-brand span',
                       '.split-pane-title']) expect(main).toContain(sel);
  });
  it('内容标题 / 城市名 / 9.3 真值几何零误伤', () => {
    expect(main).not.toContain('#currentCityName');
    expect(main).not.toContain('.g93-topbar {');
    expect(main).not.toContain('--g93-');
  });
});
