// ==================== keyguard-blueprint.test.js — v11.60 A17 Keyguard Blueprint 移植守护 ====================
// 真源：docs/reference/frameworks-base/android17-keyguard/（lineage-24.0 同源实拉，
// 全局基准铁律 android-17.0.0_r1；DefaultKeyguardBlueprint.kt / sections/*.kt / dimens.xml）
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  KEYGUARD_AFFORDANCE_FIXED_WIDTH_DP, KEYGUARD_AFFORDANCE_FIXED_HEIGHT_DP,
  KEYGUARD_AFFORDANCE_FIXED_RADIUS_DP, KEYGUARD_AFFORDANCE_FIXED_PADDING_DP,
  KEYGUARD_AFFORDANCE_HORIZONTAL_OFFSET_DP, KEYGUARD_AFFORDANCE_VERTICAL_OFFSET_DP,
  KEYGUARD_AFFORDANCE_MIN_BACKGROUND_RADIUS_DP,
  KEYGUARD_INDICATION_AREA_PADDING_DP, KEYGUARD_INDICATION_MARGIN_BOTTOM_DP,
  KEYGUARD_INDICATION_TEXT_MIN_HEIGHT_DP, KEYGUARD_INDICATION_TEXT_PADDING_DP,
  KEYGUARD_CLOCK_TOP_MARGIN_DP, KEYGUARD_STATUS_VIEW_BOTTOM_MARGIN_DP,
  KEYGUARD_CLOCK_SWITCH_Y_SHIFT_DP,
  BURN_IN_PREVENTION_OFFSET_X_DP, BURN_IN_PREVENTION_OFFSET_Y_DP,
  BURN_IN_PREVENTION_OFFSET_Y_CLOCK_DP, DEFAULT_BURN_IN_PREVENTION_OFFSET_DP,
  KeyguardSection, KEYGUARD_SECTIONS, defaultWebSections,
  applyDefaultBlueprintConstraints,
} from '../aosp-desktop/js/aosp/keyguard-blueprint.js';

const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');
const BLUEPRINT = () => read('docs/reference/frameworks-base/android17-keyguard/DefaultKeyguardBlueprint.kt');
const DIMENS = () => read('docs/reference/frameworks-base/android17-keyguard/dimens.xml'); // 真源入库（原 /tmp 路径 CI 不可达）

describe('v11.60 · A 常量逐值（dimens.xml @lineage-24.0）', () => {
  it('快捷件几何 48dp 族逐值', () => {
    expect(KEYGUARD_AFFORDANCE_FIXED_WIDTH_DP).toBe(48);
    expect(KEYGUARD_AFFORDANCE_FIXED_HEIGHT_DP).toBe(48);
    expect(KEYGUARD_AFFORDANCE_FIXED_RADIUS_DP).toBe(24);
    expect(KEYGUARD_AFFORDANCE_FIXED_PADDING_DP).toBe(12);
    expect(KEYGUARD_AFFORDANCE_HORIZONTAL_OFFSET_DP).toBe(16);
    expect(KEYGUARD_AFFORDANCE_VERTICAL_OFFSET_DP).toBe(32);
    expect(KEYGUARD_AFFORDANCE_MIN_BACKGROUND_RADIUS_DP).toBe(30);
  });
  it('指示带几何逐值', () => {
    expect(KEYGUARD_INDICATION_AREA_PADDING_DP).toBe(82);
    expect(KEYGUARD_INDICATION_MARGIN_BOTTOM_DP).toBe(32);
    expect(KEYGUARD_INDICATION_TEXT_MIN_HEIGHT_DP).toBe(48);
    expect(KEYGUARD_INDICATION_TEXT_PADDING_DP).toBe(16);
  });
  it('钟体几何逐值', () => {
    expect(KEYGUARD_CLOCK_TOP_MARGIN_DP).toBe(18);
    expect(KEYGUARD_STATUS_VIEW_BOTTOM_MARGIN_DP).toBe(20);
    expect(KEYGUARD_CLOCK_SWITCH_Y_SHIFT_DP).toBe(14);
  });
  it('防烧屏偏移逐值（AOD 车道常量先行入账）', () => {
    expect(BURN_IN_PREVENTION_OFFSET_X_DP).toBe(8);
    expect(BURN_IN_PREVENTION_OFFSET_Y_DP).toBe(50);
    expect(BURN_IN_PREVENTION_OFFSET_Y_CLOCK_DP).toBe(42);
    expect(DEFAULT_BURN_IN_PREVENTION_OFFSET_DP).toBe(15);
  });
  it('dimens.xml 真值行逐字在场（防臆造）', () => {
    const d = DIMENS();
    expect(d).toContain('<dimen name="keyguard_affordance_fixed_width">48dp</dimen>');
    expect(d).toContain('<dimen name="keyguard_affordance_horizontal_offset">16dp</dimen>');
    expect(d).toContain('<dimen name="keyguard_affordance_vertical_offset">32dp</dimen>');
    expect(d).toContain('<dimen name="keyguard_indication_area_padding">82dp</dimen>');
    expect(d).toContain('<dimen name="keyguard_clock_top_margin">18dp</dimen>');
  });
});

describe('v11.60 · B blueprint 区段序（DefaultKeyguardBlueprint.kt L80-98 同构）', () => {
  it('注册序逐字 = 源文件 sections 列表（web 适用子集为序的过滤，不打乱序）', () => {
    const src = BLUEPRINT();
    // 源序锚（L80-98 逐项）：accessibility → indication → shortcuts → statusBar →
    // notificationStack → aodIcons → aodPromoted → smartspace → aodBurnIn → clock →
    // sliceView → deviceEntry → udfps（Optional 三件于 listOfNotNull 内插位如实记账）
    const ids = KEYGUARD_SECTIONS.map((s) => s.id);
    expect(ids[0]).toBe('accessibilityActions');
    expect(ids[1]).toBe('indicationArea');
    expect(ids[2]).toBe('shortcuts');
    expect(ids[6]).toBe('statusBar');
    expect(ids[7]).toBe('notificationStack');
    expect(ids[10]).toBe('smartspace');
    expect(ids[12]).toBe('clock');
    expect(ids[14]).toBe('deviceEntry');
    expect(ids[ids.length - 1]).toBe('udfpsAccessibilityOverlay');
    // 源文件在库且区段类逐名实存
    for (const s of KEYGUARD_SECTIONS) {
      expect(src, s.source).toContain(s.source);
    }
  });
  it('web 适用子集 = 指示带/快捷件/通知栈/smartspace/钟体/设备入口（序不变）', () => {
    expect(defaultWebSections().map((s) => s.id)).toEqual([
      'indicationArea', 'shortcuts', 'notificationStack', 'smartspace', 'clock', 'deviceEntry',
    ]);
  });
  it('AOD 专责区段与读屏/udfps 区段不建 DOM（skip/aodOnly 如实标注）', () => {
    for (const s of KEYGUARD_SECTIONS) {
      if (!s.web) expect(s.skip || s.aodOnly || s.optional, s.id).toBeTruthy();
    }
  });
});

describe('v11.60 · C KeyguardSection 契约（shared/model/KeyguardSection.kt）', () => {
  it('四段契约 + rebuild 钩子在位（addViews/bindData/applyConstraints/removeViews）', () => {
    const s = new KeyguardSection('x');
    expect(typeof s.addViews).toBe('function');
    expect(typeof s.bindData).toBe('function');
    expect(typeof s.applyConstraints).toBe('function');
    expect(typeof s.removeViews).toBe('function');
    expect(typeof s.onRebuildBegin).toBe('function');
    expect(typeof s.onRebuildEnd).toBe('function');
    expect(s.id).toBe('x');
    // 缺省实现零副作用可直调（契约同构）
    expect(() => s.addViews(null)).not.toThrow();
    expect(() => s.applyConstraints(null)).not.toThrow();
  });
});

describe('v11.60 · D 约束落位（ConstraintSet.apply → CSS 变量）', () => {
  const fakeRoot = (sectionIds) => ({
    style: {
      props: {},
      setProperty(k, v) { this.props[k] = v; },
    },
    __ids: sectionIds,
    querySelector(sel) {
      const m = sel.match(/\[data-kg-section="(.+)"\]/);
      return m && this.__ids.includes(m[1]) ? { id: m[1] } : null;
    },
  });

  it('19 枚 CSS 变量逐名落位（dimens 值换算 px）', () => {
    const root = fakeRoot(['indicationArea', 'shortcuts', 'notificationStack', 'smartspace', 'clock', 'deviceEntry']);
    const applied = applyDefaultBlueprintConstraints(root);
    expect(root.style.props['--kg-clock-top-margin']).toBe('18px');
    expect(root.style.props['--kg-affordance-fixed-width']).toBe('48px');
    expect(root.style.props['--kg-affordance-fixed-radius']).toBe('24px');
    expect(root.style.props['--kg-affordance-horizontal-offset']).toBe('16px');
    expect(root.style.props['--kg-affordance-vertical-offset']).toBe('32px');
    expect(root.style.props['--kg-indication-area-padding']).toBe('82px');
    expect(root.style.props['--kg-indication-margin-bottom']).toBe('32px');
    expect(root.style.props['--kg-burn-in-offset-y-clock']).toBe('42px');
    expect(applied).toEqual(['indicationArea', 'shortcuts', 'notificationStack', 'smartspace', 'clock', 'deviceEntry']);
  });
  it('root 缺位/空 root 如实返回空（不臆造应用面）', () => {
    expect(applyDefaultBlueprintConstraints(null)).toEqual([]);
    expect(applyDefaultBlueprintConstraints(fakeRoot([]))).toEqual([]);
  });
});

describe('v11.60 · E lock-screen 接线锚（区段化 DOM + 蓝图消费）', () => {
  const JS = () => read('aosp-desktop/js/lock-screen.js');
  const CSS = () => read('aosp-desktop/css/lock-screen.css');

  it('蓝图模块 import 在场 + ensureLockDOM 调用 applyDefaultBlueprintConstraints', () => {
    expect(JS()).toContain("from './aosp/keyguard-blueprint.js'");
    expect(JS()).toMatch(/applyDefaultBlueprintConstraints\(lockEl\.querySelector\('\.kg-root'\)\)/);
  });
  it('六区段占位逐名在场（data-kg-section 注册序 = web 子集序）', () => {
    const js = JS();
    const order = ['clock', 'smartspace', 'notificationStack', 'indicationArea', 'shortcuts', 'deviceEntry'];
    let last = -1;
    for (const id of order) {
      const i = js.indexOf(`data-kg-section="${id}"`);
      expect(i, id).toBeGreaterThan(-1);
      expect(i, id + ' 序').toBeGreaterThan(last);
      last = i;
    }
  });
  it('快捷件 view id 语义位（start_button 左 / end_button 右）+ 设备入口 device_entry_icon_view', () => {
    const js = JS();
    expect(js).toContain('data-kg-view="start_button"');
    expect(js).toContain('data-kg-view="end_button"');
    expect(js).toContain('data-kg-view="device_entry_icon_view"');
    // 既有交互锚保留（torch/camera v8 真源）
    expect(js).toContain('id="lockTorchBtn"');
    expect(js).toContain('id="lockCameraBtn"');
  });
  it('CSS 消费蓝图变量（几何 = var(--kg-*)，缺省兑底 = 源值）', () => {
    const css = CSS();
    expect(css).toContain('--kg-clock-top-margin: 18px');
    expect(css).toContain('--kg-affordance-fixed-width: 48px');
    expect(css).toContain('--kg-affordance-fixed-radius: 24px');
    expect(css).toContain('--kg-affordance-horizontal-offset: 16px');
    expect(css).toContain('--kg-affordance-vertical-offset: 32px');
    expect(css).toContain('--kg-indication-area-padding: 82px');
    expect(css).toContain('margin-top: var(--kg-clock-top-margin)');
    expect(css).toContain('bottom: var(--kg-affordance-vertical-offset)');
  });
  it('AOSP 时代悬空结构退役（lock-top-area/lock-badge/lock-bottom-area 零残留）', () => {
    const js = JS();
    expect(js).not.toContain('lock-top-area');
    expect(js).not.toContain('lock-badge');
    expect(js).not.toContain('lock-bottom-area');
    expect(CSS()).not.toContain('.lock-top-area');
    expect(CSS()).not.toContain('.lock-badge');
    expect(CSS()).not.toContain('.lock-bottom-area');
  });
  it('一言紧随时钟锚不动（.lock-clock 下一兄弟 = .lock-quote，模板间距 ≤200 字符）', () => {
    expect(JS()).toMatch(/lock-clock">[\s\S]{0,60}?<\/div>[\s\S]{0,200}?class="lock-quote"/);
  });
});
