// ==================== a17-shade-truth.test.js — 通知中心 / 控制中心 A17 真值守护 ====================
// 真源：docs/reference/frameworks-base/android17-shade/（LineageOS 24.0 = A17 基线）
//   ShadeMode.kt · OverlayShade.kt · shade_config.xml · shade_dimens.xml · README.md §3
// 全局基准铁律：AOSP android-17.0.0_r1；类原生旁证；官方 Web 文档仅作取舍旁证。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');
const CSS = () => read('aosp-desktop/css/pull-panels.css');
const JS = () => read('aosp-desktop/js/dual-shade.js');
const MODE = () => read('docs/reference/frameworks-base/android17-shade/ShadeMode.kt');
const OVERLAY = () => read('docs/reference/frameworks-base/android17-shade/OverlayShade.kt');
const CONFIG = () => read('docs/reference/frameworks-base/android17-shade/shade_config.xml');
describe('A17 模式语义（ShadeMode.kt / shade_config.xml）', () => {
  it('Split 已 @Deprecated，scene container 启用时仅 Single / Dual', () => {
    expect(MODE()).toContain('@Deprecated(');
    expect(MODE()).toContain('Only `Single` and `Dual` are possible');
    expect(MODE()).toContain('data object Single');
    expect(MODE()).toContain('data object Dual');
  });
  it('出厂默认 Dual = true / isFullWidthShade = true / 手势分区 0.75', () => {
    expect(CONFIG()).toContain('<bool name="config_dualShadeEnabledByDefault">true</bool>');
    expect(CONFIG()).toContain('<bool name="config_isFullWidthShade">true</bool>');
    expect(CONFIG()).toContain('name="config_invocationGestureSplitRatio"');
    expect(CONFIG()).toContain('>0.75</item>');
  });
  it('本仓默认 classic 与真值 dual 的偏差如实登记（非样式，不擅改产品口径）', () => {
    expect(JS()).toContain('AOSP 源码默认 dual');
    expect(JS()).toContain("let m = 'classic'");
  });
});
describe('A17 浮板几何（OverlayShade.kt 逐值）', () => {
  it('isFullWidth → TopCenter；顶部圆角 0 / 底部 46dp / 宽 600dp', () => {
    expect(OVERLAY()).toContain('isFullWidth -> Alignment.TopCenter');
    expect(OVERLAY()).toContain('val topCornerRadius = if (isTopRounded) bottomCornerRadius else 0f');
    expect(OVERLAY()).toContain('VerticalExpandContainerSpec(isFloating = !isFullWidth');
    const css = CSS();
    expect(css).toContain('border-radius: 0 0 46px 46px;');
    expect(css).toContain('width: min(600px, 100%);');
    expect(css).toContain('margin-inline: auto;');
    expect(css).toContain('top: var(--md-status-bar-height, 30px);');
    expect(css).toContain('--md-shade-panel-fallback');
  });
  it('sw600dp 底部 36dp，顶部恒 0', () => {
    expect(CSS()).toContain('.dual-panel { border-radius: 0 0 36px 36px; }');
  });
  it('废弃 Split 左右双栏全量退役', () => {
    const css = CSS();
    expect(css).not.toContain('50vw');
    expect(css).not.toContain('.dual-panel.notif { left: 16px; }');
    expect(css).not.toContain('.dual-panel.qs { right: 16px; }');
  });
  it('Dual 小屏 sharing a space：呼起一块先收另一块，0.75 分区保留', () => {
    expect(JS()).toContain("closePanel(which === 'notif' ? 'qs' : 'notif')");
    expect(JS()).toContain('GESTURE_SPLIT_RATIO = 0.75');
    expect(CSS()).toContain('.dual-invocation-zone .diz-hit.notif { width: 75%; }');
    expect(CSS()).toContain('.dual-invocation-zone .diz-hit.qs { width: 25%; }');
  });
});
