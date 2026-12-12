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
  it('出厂默认 dual 落地（config_dualShadeEnabledByDefault=true），无产品口径偏差', () => {
    expect(JS()).toContain("let m = 'dual'");
    expect(JS()).toContain("localStorage.getItem(MODE_KEY) || 'dual'");
    expect(JS()).not.toContain("let m = 'classic'");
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
    expect(JS()).toContain("closePanel(which === 'notif' ? 'qs' : 'notif', false, true)");
    expect(JS()).toContain('GESTURE_SPLIT_RATIO = 0.75');
    expect(CSS()).toContain('.dual-invocation-zone .diz-hit.notif { width: 75%; }');
    expect(CSS()).toContain('.dual-invocation-zone .diz-hit.qs { width: 25%; }');
  });
  it('A17 面板非纯色：panelBackground(blurSupported=true) 半透明 + 强化模糊层', () => {
    const css = CSS();
    const block = css.match(/\.dual-panel \{[\s\S]*?\n\}/)?.[0] || '';
    expect(block).toContain('color-mix(');
    expect(block).toContain('transparent');
    // 纯色兜底（不透明 surface-container）不得再作为面板本体底色
    expect(block).not.toMatch(/background:\s*var\(--md-shade-panel-fallback[^;]*\);/);
    // scrim 暗化 + 全屏 underlay + 面板级 bf 三层在场
    expect(css).toContain('.dual-scrim {');
    expect(css).toContain('backdrop-filter: blur(14px)');
    expect(css).toContain('.pp-blur-underlay {');
    expect(css).toContain('backdrop-filter: blur(20px) saturate(1.8)');
    // 面板级强化层落定后挂类（隐藏面板 / motion 期不进 backdrop 合成路径）
    expect(css).toContain('.dual-panel.frost-on {');
    expect(css).toContain('backdrop-filter: blur(28px) saturate(1.5)');
    // frost↔motion 互斥律：跟手 / 瞬收期硬切 bf
    expect(css).toMatch(/\.dual-panel\.no-anim,\s*\n\.dual-panel\.dragging \{[^}]*backdrop-filter: none/);
  });
  it('dual-shade.js 接上壁纸模糊通道（落定 frost + 跟手预烘焙）', () => {
    const js = JS();
    expect(js).toContain("import { tweenPanelBlurProgress, setPanelBlurProgress } from './desktop-blur.js'");
    expect(js).toContain("document.getElementById('ppBlurUnderlay')?.classList.add('on')");
    expect(js).toContain('setPanelBlurProgress(Math.min(1, over / h))');
    expect(js).toContain('stopDualFrost()');
    expect(js).toContain("classList.add('frost-on')");
    expect(js).toContain("classList.remove('frost-on')");
    // 2026-12-13：切板保活语义（swapping && frostReady）——真值接线不变，新增第二参
    expect(js).toContain('syncDualFrost(true, swapping && frostReady)');
    expect(js).toContain('syncDualFrost(false)');
    expect(js).toContain('function syncDualFrost(open, keepFrost = false)');
  });
});

// 2026-12-13：控制中心图标不显示（磁贴折叠态内联 opacity:0 被迁入 Dual 浮板后永不恢复）
describe('2026-12-13 Dual 浮板接管活节点 · 经典 morph 残留清场', () => {
  const JS = () => read('aosp-desktop/js/dual-shade.js');
  const PULL = () => read('aosp-desktop/js/pull-down-gesture.js');

  it('dual-shade.js：迁移后清磁贴折叠内联 + 切板 frost 连续', () => {
    const js = JS();
    expect(js).toContain('function clearClassicMorphResiduals()');
    expect(js).toMatch(/clearClassicMorphResiduals\(\);/);
    expect(js).toContain("p.style.opacity = '';");
    expect(js).toContain("p.style.transform = '';");
    expect(js).toContain('const swapping = isDualPanelOpen(');
    expect(js).toContain('const frostReady = ');
    expect(js).toContain('.dual-panel.frost-on:not(.open)');
    expect(js).toContain('keepFrost && open');
  });

  it('pull-down-gesture.js：Dual 模式 scene morph 早退（含 __sceneMorphResync 重渲染钩子）', () => {
    const p = PULL();
    expect(p).toContain("if (document.body.dataset.shadeMode === 'dual') return;");
    const at = p.indexOf('function applySceneMorph(');
    expect(at).toBeGreaterThan(-1);
    const fn = p.slice(at, at + 700);
    expect(fn).toContain("document.body.dataset.shadeMode === 'dual'");
  });
});

describe('A17 网格分派（GridLayoutTypeRepository.kt 逐字）', () => {
  const REPO = () => read('docs/reference/frameworks-base/android17-shade/GridLayoutTypeRepository.kt');
  const QS = () => read('aosp-desktop/js/quick-settings.js');
  it('Single=Paginated / Dual=Infinite 真值在卷', () => {
    expect(REPO()).toContain('defaultLayoutType = flowOf(PaginatedGridLayoutType)');
    expect(REPO()).toContain('dualShadeLayoutType = flowOf(InfiniteGridLayoutType)');
  });
  it('renderQuickSettingsGrid 按模式分派：Dual 单页、无 PagerDots', () => {
    const q = QS();
    expect(q).toContain("import { getShadeMode } from './dual-shade.js'");
    expect(q).toContain("const dualGrid = getShadeMode() === 'dual'");
    expect(q).toContain('? [activeTiles]');
    expect(q).toContain(': distributeTiles(activeTiles');
    expect(q).toContain('if (!dualGrid) pages.forEach');
    expect(q).toContain("document.addEventListener('md3-shade-mode-changed'");
    expect(JS()).toContain("document.dispatchEvent(new CustomEvent('md3-shade-mode-changed'");
    expect(JS()).toContain('启动序列收口');
  });
  it('CSS：Dual 无限网格（无 snap / 无分页圆点）', () => {
    const css = CSS();
    expect(css).toContain('body[data-shade-mode="dual"] .qs-paged-viewport');
    expect(css).toContain('scroll-snap-type: none');
    expect(css).toContain('body[data-shade-mode="dual"] .qs-page-indicator { display: none; }');
  });
});

describe('A17 工具栏与磁贴图标（shade_dimens.xml 逐值）', () => {
  const DIM = () => read('docs/reference/frameworks-base/android17-shade/shade_dimens.xml');
  it('尺寸真值在卷：48dp 工具栏/按钮/24dp 图标/36dp 彩底/8dp 底 padding', () => {
    const d = DIM();
    for (const v of ['overlay_qs_layout_toolbar_height">48dp', 'toolbar_button_size">48dp',
      'toolbar_button_icon_size">24dp', 'toolbar_button_colored_background_size">36dp',
      'toolbar_bottom_padding">8dp', 'overlay_qs_layout_horizontal_padding">16dp']) expect(d).toContain(v);
  });
  it('CSS 逐值落地（不沿用 44/20/14 18 6 自造值）', () => {
    const css = CSS();
    expect(css).toContain('.qs-action-btn {\n  width: 48px;');
    expect(css).toContain('.qs-action-btn svg {\n  width: 24px;');
    expect(css).toContain('height: 48px;');
    expect(css).toContain('padding: 0 16px 8px;');
    expect(css).toContain('radial-gradient(circle at center');
    expect(css).not.toContain('padding: 14px 18px 6px;');
  });
  it('磁贴图标已对齐（大磁贴 28dp / 普通 32dp），不再改动', () => {
    const css = CSS();
    expect(DIM()).toContain('common_tile_default_icon_size">32dp');
    expect(DIM()).toContain('common_tile_default_large_tile_icon_size">28dp');
    expect(css).toContain('.qs-tile-icon-wrap svg {\n  width: 28px;\n  height: 28px;');
    expect(css).toContain('.qs-tile-pill.size-small .qs-tile-icon-wrap svg {\n  width: 32px;\n  height: 32px;');
  });
});
