// ==================== statusbar-icon-single-source.test.js — L2 状态栏图标单源守护 ====================
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = join(import.meta.dirname, '..');
const html = readFileSync(join(ROOT, 'aosp-desktop/index.html'), 'utf8');
const css = readFileSync(join(ROOT, 'aosp-desktop/css/status-bar.css'), 'utf8');
const js = readFileSync(join(ROOT, 'aosp-desktop/js/status-bar.js'), 'utf8');

describe('L2 · 静态 5G 纯文本退役', () => {
  it('两处静态文本 5G 与 11px 内联字号归零', () => {
    expect(html).not.toContain('font-size:11px;font-weight:700;letter-spacing:-0.2px;');
    expect(html).not.toContain('>5G</span>');
  });
  it('桌面与应用窗口状态栏各留一个 badge 接线位', () => {
    expect((html.match(/class="status-icon mobile-data-badge"/g) || []).length).toBe(2);
  });
});

describe('L2 · CSS 单一出口与真值视口', () => {
  it('--md-sb-icon-size 唯一出口，普通图标消费令牌', () => {
    expect(css).toContain('--md-sb-icon-size: 16px');
    expect(css).toContain('width: var(--md-sb-icon-size, 16px)');
    expect(css).toContain('height: var(--md-sb-icon-size, 16px)');
  });
  it('徽章保留 AOSP 宽扁 20×13，不被 16×16 拉伸', () => {
    expect(css).toContain('.status-icon.mobile-data-badge svg');
    expect(css).toContain('width: 20px');
    expect(css).toContain('height: 13px');
  });
});

describe('L2 · JS 真值链零改动', () => {
  it('mobileBadgeSvg 仍 32×20 视口 + 20×13 徽章，renderMobileBadge 消费同类', () => {
    expect(js).toContain('viewBox="0 0 32 20" width="20" height="13"');
    expect(js).toContain("querySelectorAll('.mobile-data-badge')");
    expect(js).toContain('class="status-icon mobile-data-badge"');
  });
});
