// ==================== files-wide-layout.test.js — 分栏边界与组件归位 ====================
//
// 契约：导航归 rail、操作归顶栏右侧、内容直接铺满、瞬时反馈只盖主区。
// 全屏单栏的 v7.70 左缘海拔阴影保留；分栏态（应用内 rail / 系统分屏窗格）
// 由边界线表达层级，投影不得越过 rail 右缘或压在顶栏下缘。
// 系统分屏与应用内 rail 二者只留其一，避免双重分栏挤压内容。

import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf-8');

const filesCss = src('aosp-desktop/css/files-app.css');
const splitCss = src('aosp-desktop/css/split-screen.css');
const filesJs = src('aosp-desktop/js/apps/files.js');

describe('分栏边界单一真源', () => {
  test('rail 宽度提为变量，rail 消费该变量', () => {
    expect(filesCss).toContain('--fj-rail-w: 216px;');
    expect(filesCss).toContain('width: var(--fj-rail-w);');
  });

  test('浮层归位偏移共用同一变量，不各自硬编码', () => {
    expect(filesCss).toContain('.fj-app.fj-wide .fj-sheetwrap,\n.fj-app.fj-wide .fj-preview { left: var(--fj-rail-w); }');
    expect(filesCss).toContain('.fj-app.fj-wide .fj-snack { left: calc(var(--fj-rail-w) + 16px); }');
    expect(filesCss).toContain('.fj-app.fj-wide .fj-screens { overflow: hidden; }');
  });

  test('系统分屏窗格上下文退役子页与预览投影', () => {
    expect(splitCss).toContain('#splitScreenOverlay .fj-sub,\n#splitScreenOverlay .fj-preview {\n  box-shadow: none;\n}');
  });

  test('分栏态子页/预览投影归零，全屏单栏真值行原样保留', () => {
    expect(filesCss).toContain('.fj-app.fj-wide .fj-sub,\n.fj-app.fj-wide .fj-preview { box-shadow: none; }');
    expect(filesCss).toContain('box-shadow: -12px 0 32px rgba(0, 0, 0, 0.45);');
  });
});

describe('顶栏与组件归位', () => {
  test('应用内大标题退役，顶栏只留右对齐操作', () => {
    expect(filesCss).toContain('.fj-top .fj-title { display: none; }');
    expect(filesCss).toContain('.fj-top { justify-content: flex-end; min-height: 48px; padding: 4px 12px 4px 16px; }');
  });

  test('子页在场时顶栏让位给唯一内容顶栏', () => {
    expect(filesCss).toContain('.fj-app.fj-submode .fj-top { display: none; }');
    expect(filesJs).toContain("app.classList.add('fj-submode')");
    expect(filesJs).toContain("app.classList.remove('fj-submode')");
    expect(filesJs.indexOf("app.classList.remove('fj-submode')")).toBeGreaterThan(filesJs.indexOf('subEl.classList.remove(\'on\', \'anim-out\');'));
  });

  test('rail 图标牌改 M3 容器角色面，自造渐变与裸白退役', () => {
    const block = filesCss.slice(filesCss.indexOf('.fj-rail .fj-rail-logo .lg {'), filesCss.indexOf('.fj-rail .fj-rail-logo .lg svg'));
    expect(block).toContain('var(--md-primary-container');
    expect(block).toContain('var(--md-on-primary-container');
    expect(block).not.toContain('linear-gradient');
    expect(block).not.toContain('#fff');
  });

  test('宽屏列表与分类网格居中', () => {
    expect(filesCss).toContain('.fj-app.fj-wide .fj-vlist { margin-inline: auto; }');
    expect(filesCss).toContain('.fj-app.fj-wide .fj-gwrap { margin-inline: auto; }');
    expect(filesCss).toContain('.fj-app.fj-wide .fj-vlist { max-width: 860px; }');
  });
});

describe('禁止双重分栏', () => {
  test('系统分屏窗格内不启用应用内 rail，原断点判定不降级', () => {
    expect(filesJs).toContain("app.classList.toggle('fj-wide', app.clientWidth >= 620)");
    expect(filesJs).toContain("if (app.closest && app.closest('#splitScreenOverlay')) app.classList.remove('fj-wide');");
    expect(filesJs.indexOf("app.classList.toggle('fj-wide'")).toBeLessThan(filesJs.indexOf("app.closest('#splitScreenOverlay')"));
  });
});
