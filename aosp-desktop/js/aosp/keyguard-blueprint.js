// ==================== keyguard-blueprint.js — A17 KeyguardBlueprint/KeyguardSection 移植 ====================
//
// 真源（全局基准铁律 docs/aosp-porting-discipline.md：AOSP android-17.0.0_r1 唯一真源，
// 经 LineageOS lineage-24.0 同源实拉，sha256 见 manifest.a17.sha256 仓）：
//   packages/SystemUI/src/com/android/systemui/keyguard/ui/view/layout/blueprints/DefaultKeyguardBlueprint.kt
//   packages/SystemUI/src/com/android/systemui/keyguard/ui/view/layout/sections/*.kt
//   packages/SystemUI/src/com/android/systemui/keyguard/shared/model/KeyguardSection.kt
//   packages/SystemUI/res/values/dimens.xml（keyguard_* / burn_in_* 常量族）
// 参考原件入库：docs/reference/frameworks-base/android17-keyguard/（本仓 README 记账）。
//
// A17 锁屏 = KeyguardBlueprint（区段序）+ KeyguardSection（addViews/bindData/
// applyConstraints/removeViews 四段契约）的 compose 模型：DefaultKeyguardBlueprint.kt
// L80-98 的 sections 列表顺序即锁屏根视图的区段注册序。本模块逐字同构该序与该契约，
// Web 适配面 = applyConstraints 落 CSS 自定义属性（ConstraintSet → var(--kg-*)），
// ConstraintLayout 约束求解由 flex 列布局承担（工程适配，见 lock-screen.css 消费注）。
//
// 纯逻辑层：零 DOM 依赖（rootEl 可为 happy-dom/jsdom 元素），测试面独立。

/* ---------- dimens.xml 权威值（lineage-24.0 res/values/dimens.xml 逐值） ---------- */

// DefaultShortcutsSection.applyConstraints：start_button/end_button 几何
export const KEYGUARD_AFFORDANCE_FIXED_WIDTH_DP = 48;   // keyguard_affordance_fixed_width
export const KEYGUARD_AFFORDANCE_FIXED_HEIGHT_DP = 48;  // keyguard_affordance_fixed_height
export const KEYGUARD_AFFORDANCE_FIXED_RADIUS_DP = 24;  // keyguard_affordance_fixed_radius
export const KEYGUARD_AFFORDANCE_FIXED_PADDING_DP = 12; // keyguard_affordance_fixed_padding
export const KEYGUARD_AFFORDANCE_HORIZONTAL_OFFSET_DP = 16; // keyguard_affordance_horizontal_offset
export const KEYGUARD_AFFORDANCE_VERTICAL_OFFSET_DP = 32;   // keyguard_affordance_vertical_offset
export const KEYGUARD_AFFORDANCE_MIN_BACKGROUND_RADIUS_DP = 30; // keyguard_affordance_min_background_radius

// DefaultIndicationAreaSection / KeyguardIndicationArea：指示带几何
export const KEYGUARD_INDICATION_AREA_PADDING_DP = 82;      // keyguard_indication_area_padding
export const KEYGUARD_INDICATION_MARGIN_BOTTOM_DP = 32;     // keyguard_indication_margin_bottom
export const KEYGUARD_INDICATION_TEXT_MIN_HEIGHT_DP = 48;   // keyguard_indication_text_min_height
export const KEYGUARD_INDICATION_TEXT_PADDING_DP = 16;      // keyguard_indication_text_padding
export const KEYGUARD_INDICATION_Y_TRANSLATION_DP = 40;     // keyguard_indication_y_translation

// ClockSection / 状态视图：钟体几何
export const KEYGUARD_CLOCK_TOP_MARGIN_DP = 18;         // keyguard_clock_top_margin
export const KEYGUARD_STATUS_VIEW_BOTTOM_MARGIN_DP = 20; // keyguard_status_view_bottom_margin
export const KEYGUARD_CLOCK_SWITCH_Y_SHIFT_DP = 14;     // keyguard_clock_switch_y_shift

// AOD 防烧屏（AodBurnInSection 域；web AOD 车道消费，常量先行入账）
export const BURN_IN_PREVENTION_OFFSET_X_DP = 8;        // burn_in_prevention_offset_x
export const BURN_IN_PREVENTION_OFFSET_Y_DP = 50;       // burn_in_prevention_offset_y
export const BURN_IN_PREVENTION_OFFSET_Y_CLOCK_DP = 42; // burn_in_prevention_offset_y_clock
export const DEFAULT_BURN_IN_PREVENTION_OFFSET_DP = 15; // default_burn_in_prevention_offset

/* ---------- KeyguardSection（shared/model/KeyguardSection.kt 契约同构） ---------- */

export class KeyguardSection {
  constructor(id) { this.id = id; }

  /** Adds the views to the root view.（web = 期望 root 内已按 section 占位；缺位则跳过） */
  addViews(rootEl) {}

  /** Binds the views to data.（web = 文本/状态绑定，lock-screen.js 单源 tick 驱动） */
  bindData(rootEl) {}

  /** Applies layout constraints to the view in respect to the root view.（web = CSS 变量） */
  applyConstraints(rootEl) {}

  /** Removes views and does any data binding destruction. */
  removeViews(rootEl) {}

  /** Notifies the section is being rebuilt */
  onRebuildBegin() {}
  /** Notifies the section is being rebuilt complete */
  onRebuildEnd() {}
}

/* ---------- DefaultKeyguardBlueprint.kt L80-98 区段注册序（逐字同构） ----------
 * Optional 区段（ambientIndication/settingsPopupMenu/batteryCharging/sliceView）与
 * AOD 专责区段（aodNotificationIcons/aodPromotedNotification/aodBurnIn）web 车道
 * 不适用：AOD = aod-ui.js 独立覆盖层（KeyguardSectionsModule @Named 注入缺位语义）；
 * accessibilityActions/udfpsAccessibilityOverlay = 硬件/读屏宿主层等价，不建 DOM。
 * statusBar = 宿主 .status-bar 系统层（DefaultStatusBarSection 在 AOSP 挂系统状态栏
 * 进 keyguard root；md3 锁屏态状态栏常驻，section 记账不建 DOM）。 */
export const KEYGUARD_SECTIONS = [
  { id: 'accessibilityActions', source: 'AccessibilityActionsSection', web: false, skip: '读屏动作 = 宿主 a11y 层等价' },
  { id: 'indicationArea', source: 'DefaultIndicationAreaSection', web: true, views: ['keyguard_indication_area'] },
  { id: 'shortcuts', source: 'DefaultShortcutsSection', web: true, views: ['start_button', 'end_button'] },
  { id: 'ambientIndication', source: 'defaultAmbientIndicationAreaSection', web: false, optional: true },
  { id: 'settingsPopupMenu', source: 'DefaultSettingsPopupMenuSection', web: false, optional: true },
  { id: 'batteryCharging', source: 'batteryChargingPopupMenuSection', web: false, optional: true },
  { id: 'statusBar', source: 'DefaultStatusBarSection', web: false, skip: '状态栏 = 宿主 .status-bar 常驻系统层' },
  { id: 'notificationStack', source: 'DefaultNotificationStackScrollLayoutSection', web: true, views: ['lock_notifications'] },
  { id: 'aodNotificationIcons', source: 'AodNotificationIconsSection', web: false, aodOnly: true },
  { id: 'aodPromotedNotification', source: 'AodPromotedNotificationSection', web: false, aodOnly: true },
  { id: 'smartspace', source: 'SmartspaceSection', web: true, views: ['bc_smartspace_view'] },
  { id: 'aodBurnIn', source: 'AodBurnInSection', web: false, aodOnly: true },
  { id: 'clock', source: 'ClockSection', web: true, views: ['lockscreen_clock_view_small', 'lockscreen_clock_view_large'] },
  { id: 'keyguardSliceView', source: 'KeyguardSliceViewSection', web: false, optional: true },
  { id: 'deviceEntry', source: 'DefaultDeviceEntrySection', web: true, views: ['device_entry_icon_view'] },
  { id: 'udfpsAccessibilityOverlay', source: 'DefaultUdfpsAccessibilityOverlaySection', web: false, skip: 'udfps = 指纹传感器硬件语义' },
];

/** DefaultKeyguardBlueprint.kt sections 列表（L80-98）的 web 适用子集（保持注册序） */
export function defaultWebSections() {
  return KEYGUARD_SECTIONS.filter((s) => s.web);
}

/**
 * Blueprint 约束落位（ConstraintSet.apply → CSS 自定义属性；lock-screen.css 消费）。
 * 返回实际标注的 section id 列表（root 内占位缺位 = 该 section 未 apply，如实返回）。
 */
export function applyDefaultBlueprintConstraints(rootEl) {
  if (!rootEl) return [];
  const vars = {
    '--kg-clock-top-margin': `${KEYGUARD_CLOCK_TOP_MARGIN_DP}px`,
    '--kg-status-view-bottom-margin': `${KEYGUARD_STATUS_VIEW_BOTTOM_MARGIN_DP}px`,
    '--kg-clock-switch-y-shift': `${KEYGUARD_CLOCK_SWITCH_Y_SHIFT_DP}px`,
    '--kg-affordance-fixed-width': `${KEYGUARD_AFFORDANCE_FIXED_WIDTH_DP}px`,
    '--kg-affordance-fixed-height': `${KEYGUARD_AFFORDANCE_FIXED_HEIGHT_DP}px`,
    '--kg-affordance-fixed-radius': `${KEYGUARD_AFFORDANCE_FIXED_RADIUS_DP}px`,
    '--kg-affordance-fixed-padding': `${KEYGUARD_AFFORDANCE_FIXED_PADDING_DP}px`,
    '--kg-affordance-horizontal-offset': `${KEYGUARD_AFFORDANCE_HORIZONTAL_OFFSET_DP}px`,
    '--kg-affordance-vertical-offset': `${KEYGUARD_AFFORDANCE_VERTICAL_OFFSET_DP}px`,
    '--kg-affordance-min-bg-radius': `${KEYGUARD_AFFORDANCE_MIN_BACKGROUND_RADIUS_DP}px`,
    '--kg-indication-area-padding': `${KEYGUARD_INDICATION_AREA_PADDING_DP}px`,
    '--kg-indication-margin-bottom': `${KEYGUARD_INDICATION_MARGIN_BOTTOM_DP}px`,
    '--kg-indication-text-min-height': `${KEYGUARD_INDICATION_TEXT_MIN_HEIGHT_DP}px`,
    '--kg-indication-text-padding': `${KEYGUARD_INDICATION_TEXT_PADDING_DP}px`,
    '--kg-indication-y-translation': `${KEYGUARD_INDICATION_Y_TRANSLATION_DP}px`,
    '--kg-burn-in-offset-x': `${BURN_IN_PREVENTION_OFFSET_X_DP}px`,
    '--kg-burn-in-offset-y': `${BURN_IN_PREVENTION_OFFSET_Y_DP}px`,
    '--kg-burn-in-offset-y-clock': `${BURN_IN_PREVENTION_OFFSET_Y_CLOCK_DP}px`,
    '--kg-default-burn-in-offset': `${DEFAULT_BURN_IN_PREVENTION_OFFSET_DP}px`,
  };
  for (const [k, v] of Object.entries(vars)) rootEl.style.setProperty(k, v);
  // 区段占位记账：web 适用区段在 root 内的 data-kg-section 标注（缺位 = 未 apply）
  const web = defaultWebSections().map((s) => s.id);
  return web.filter((id) => rootEl.querySelector(`[data-kg-section="${id}"]`));
}
