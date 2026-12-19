// ==================== dual-shade-swipe-dismiss.test.js — Dual 面板内上划收起守护 ====================
// 背景：A17 出厂默认 Dual（config_dualShadeEnabledByDefault=true），经典轨道
// pull-down-gesture.js 的「Shade 场景上滑 → 收起面板」全链随经典轨道隐藏而失效，
// 面板内上划无接管，只能点 scrim 空白关闭。本轮在 dual-shade.js 补同结算律通道。
// 验收面：① 纯判定与 classic 阈值逐字同值；② 方向门控/滚动顶判定/尾随 click 抑制/
// cancel 不提交/状态栏令牌同步 五处接线锚；③ 不改开合动画与既有下拉通道。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { shouldDismissDualPanel } from '../aosp-desktop/js/dual-shade.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const DUAL = src('aosp-desktop/js/dual-shade.js');
const CLASSIC = src('aosp-desktop/js/pull-down-gesture.js');

describe('shouldDismissDualPanel（与 classic L924 结算律同值）', () => {
  it('距离足够：dy < -60 即提交', () => {
    expect(shouldDismissDualPanel(-61, 0)).toBe(true);
    expect(shouldDismissDualPanel(-60, 0)).toBe(false);
  });
  it('快速上甩：upwardSpeed > 0.35 即提交（短距离亦可）', () => {
    expect(shouldDismissDualPanel(-8, 0.36)).toBe(true);
    expect(shouldDismissDualPanel(-8, 0.35)).toBe(false);
  });
  it('组合档：dy < -30 且 speed > 0.18', () => {
    expect(shouldDismissDualPanel(-31, 0.19)).toBe(true);
    expect(shouldDismissDualPanel(-30, 0.19)).toBe(false);
    expect(shouldDismissDualPanel(-31, 0.18)).toBe(false);
  });
  it('不足则回弹，绝不卡住', () => {
    expect(shouldDismissDualPanel(-20, 0.05)).toBe(false);
    expect(shouldDismissDualPanel(-30, 0.1)).toBe(false);
    expect(shouldDismissDualPanel(5, 0)).toBe(false);
  });
  it('classic 判定式逐字同值（双实现线不得漂移）', () => {
    expect(CLASSIC).toContain('dy < -60 || upwardSpeed > 0.35 || (dy < -30 && upwardSpeed > 0.18)');
    expect(DUAL).toContain('dy < -60 || upwardSpeed > 0.35 || (dy < -30 && upwardSpeed > 0.18)');
  });
});

describe('Dual 上划通道接线', () => {
  it('bindPanelDismiss / initDualClickSwallow 在 initDualShade 内调用', () => {
    expect(DUAL).toContain('bindPanelDismiss();');
    expect(DUAL).toContain('initDualClickSwallow();');
  });
  it('方向门控与滚动顶判定（classic 同义）', () => {
    expect(DUAL).toContain('dy < -5 && Math.abs(dy) > Math.abs(dx) * 0.4');
    expect(DUAL).toContain('sc.scrollTop > 0');
    expect(DUAL).toContain("'#notiPanelScroll, #qsPanelScroll, #qsInnerScroll'");
  });
  it('跟手位移 1.08 倍率 + scrim α / blur 跟手', () => {
    expect(DUAL).toContain('dy * 1.08');
    expect(DUAL).toContain('getNotificationScrimAlpha(');
    expect(DUAL).toContain('setPanelBlurProgress(');
  });
  it('frost↔motion 互斥 + 提交/回弹/cancel 三路径', () => {
    expect(DUAL).toContain('stopDualFrost();');
    expect(DUAL).toContain('closePanel(o.which);');
    expect(DUAL).toContain('syncDualFrost(true);');
    expect(DUAL).toContain("settle(e, true)");
  });
  it('尾随 click 一次性抑制（classic v7.86 同款 400ms）', () => {
    expect(DUAL).toContain('dualClickSwallowUntil = performance.now() + 400;');
    expect(DUAL).toContain('suppressDualTrailingClick();');
  });
  it('通知卡垂直意图交还真实父级（Dual 下派发到 open 的 dual 面板）', () => {
    const NOTI = src('aosp-desktop/js/notifications.js');
    expect(NOTI).toContain("document.body.dataset.shadeMode === 'dual'");
    expect(NOTI).toContain("document.querySelector('.dual-panel.notif.open')");
    expect(NOTI).toContain("document.getElementById('pullPanelsOverlay') || me.target");
    // 垂直意图判据仍是 AOSP NotificationSwipeHelper 同义式，未降级
    expect(NOTI).toContain('Math.abs(dragDy) > 8 && Math.abs(dragDy) > Math.abs(raw) * 1.2');
  });
});

describe('状态栏高度令牌同步（退出后状态栏重叠）', () => {
  it('syncZoneH 写 --md-status-bar-height 实测值', () => {
    expect(DUAL).toContain("document.documentElement.style.setProperty('--md-status-bar-height', `${h}px`);");
    expect(DUAL).toContain("zone.style.height = `${h}px`;");
  });
  it('dual-panel top / 收起外移量仍消费同一令牌（零自造数值）', () => {
    const css = src('aosp-desktop/css/pull-panels.css');
    expect(css).toContain('top: var(--md-status-bar-height, 30px);');
    expect(css).toContain('transform: translateY(calc(-100% - var(--md-status-bar-height, 30px) - 56px));');
  });
});
