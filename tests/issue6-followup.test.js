// ==================== issue6-followup.test.js — issue #6 用户实测回访修复回归 ====================
// v7.48：v7.47 上站后用户实测回访（文字反馈，无新截图）四项：
//   ① 滑动列表全局治理 —— 宽屏 480px 窄栏 padding 钳制取消（「实际屏幕宽度完全够用」）
//   ② 横向滑出屏幕钳死 —— overflow-y:auto 令 overflow-x 计算值 auto 的容器全部显式 hidden
//   ③ 移除电池健康 —— 上下文菜单假快捷项 + 设置电池页写死 98% 假数据行
//   ④ stretch 拉伸只随单次滑动 —— 手指停住不松手不再保持拉伸态（140ms 就地回弹）
// v7.57（issue #8）：④ 语义按用户最新议题反转 —— 议题附件 hello.html（AOSP EdgeEffect
//   1:1 移植）明确「触顶后继续朝对应方向滑动时，拉伸动画应当是保持的，而不是恢复」，
//   v7.48 的停住回弹移除，恢复 AOSP 原生「拉伸保持到松手」语义（锚点断言同步反转）。

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

describe("① 面板窄栏移除 — 内容随面板铺开", () => {
  const css = read("aosp-desktop/css/pull-panels.css");

  it("场景列（.shade-column/.qs-column）不再用 (100vw-480px)/2 宽屏窄栏 padding", () => {
    expect(css).not.toContain("calc((100vw - 480px) / 2)");
    // 自适应安全边距落地（v7.84 场景列继承旧 .pull-panel padding 职责）
    expect(css).toMatch(/\.shade-column,[\s\S]*?\.qs-column \{[^}]*clamp\(16px, 3vw, 40px\)/);
  });

  it(".qs-tiles-grid 列格局（v7.63 起 4 列基准；v7.80 平板改 4 列近方，宽药丸跨 2 格）", () => {
    // v7.62 演进：auto-fill 自适应列 → Android 16 QPR1 可调磁贴网格
    //（2×1 宽药丸 grid-column: span 2 需要确定列数语义，auto-fill 下 span 无从谈起）
    // v7.63 演进：手机 4 列（宽药丸一行 2 枚）；v7.80 演进：平板 6 列（A16 官方图胶囊口径）
    // 废弃 → 4 列近方磁贴（v4 A17 分家录屏逐帧实测 107×92 W:H 1.16）
    expect(css).toMatch(/\.qs-tiles-grid \{[^}]*repeat\(4, minmax\(0, 1fr\)\)/);
    // v11.50 重锚：gap 8px 收归基础规则（真源 LOS 24.0 dimens.xml qs_tile_margin_horizontal=8dp；
    // 旧分家媒体块 8px 覆盖随块退役，全断点一套几何）
    expect(css).toMatch(/\.qs-tiles-grid \{[^}]*gap: 8px/);
    expect(css).not.toContain('.qs-tiles-grid { gap: 10px; }');
    expect(css).not.toContain("repeat(auto-fill, minmax(230px, 1fr))");
  });
});

describe("② 横向滑出钳死 — 纵滚容器 overflow-x 显式 hidden", () => {
  const panels = read("aosp-desktop/css/pull-panels.css");
  const base = read("aosp-desktop/css/base.css");

  it(".panel-scroll overflow-x:hidden + 子项宽度上限", () => {
    expect(panels).toMatch(/\.panel-scroll \{[^}]*overflow-x:\s*hidden/);
    expect(panels).toContain(".panel-scroll > * {\n  max-width: 100%;\n}");
  });

  it("系统级纵滚容器统一 overflow-x:hidden（base.css 纪律块）", () => {
    // 纪律块五容器：app-page / folder-grid / panel-scroll / edit-tiles-view /
    // search-items-wrap / theme-body —— search-quick-chips 例外（横向芯片设计）
    for (const sel of [".app-page", ".folder-grid", ".edit-tiles-view", ".search-items-wrap", ".theme-body"]) {
      expect(base).toContain(sel);
    }
    expect(base).toMatch(/v7\.48 纵向滚动容器横向溢出一律钳死[\s\S]*?overflow-x: hidden;/);
    // 子项上限规则存在
    expect(base).toMatch(/\.app-page > \*,[\s\S]*?max-width: 100%;/);
  });

  it(".search-quick-chips 保持横向芯片设计不被钳死", () => {
    // 例外容器不出现在 overflow-x:hidden 规则的选择器列表（横向滚动是其设计意图）
    const block = base.match(/\n\.app-page,\n\.folder-grid,\n\.panel-scroll,\n\.edit-tiles-view,\n\.search-items-wrap,\n\.theme-body \{\n  overflow-x: hidden;\n\}/);
    expect(block).toBeTruthy();
  });
});

describe("③ 移除电池健康 — 无实际用处的假功能下架", () => {
  const ctx = read("aosp-desktop/js/context-menu.js");
  const settings = read("aosp-desktop/js/apps/settings.js");

  it("长按设置图标的快捷菜单不再含「电池健康」项", () => {
    expect(ctx).not.toContain("title: '电池健康'");
    expect(ctx).not.toContain('"电池健康"');
    expect(ctx).toMatch(/v7\.48：移除「电池健康」快捷项/);
  });

  it("设置电池页不再含写死 98% 的「电池最大健康容量」行", () => {
    expect(settings).not.toContain(">电池最大健康容量</span>");
    expect(settings).not.toContain(">98%</span>");
    // 省电模式行保留（真实功能）
    expect(settings).toContain("settingsBatterySaverSwitch");
  });
});

describe("④ stretch 拉伸保持 — AOSP 1:1 语义（v7.57 反转 v7.48）", () => {
  const src = read("aosp-desktop/js/scroll-fx.js");

  it("v7.48 停住回弹计时器已整体移除（_armIdleRelease/_disarmIdleRelease 不复存在）", () => {
    expect(src).not.toContain("_armIdleRelease");
    expect(src).not.toContain("_disarmIdleRelease");
    expect(src).not.toContain("_idleReleaseTimer");
  });

  it("AOSP 1:1 语义锚点：松手（onRelease）是拉伸唯一回落入口，STATE_PULL 恒保持", () => {
    expect(src).toMatch(/v7\.57：AOSP 1:1 —— 松手（onRelease）是拉伸唯一回落入口/);
    expect(src).toMatch(/拖拽出界期间 STATE_PULL 恒保持 mDistance/);
  });

  it("engage 释放路径仅 onRelease 两边缘 + ensureRaf（无中途回落分支）", () => {
    const up = src.match(/if \(this\._pullEngaged\) \{[\s\S]*?\n    \}/);
    expect(up).toBeTruthy();
    expect(up[0]).toContain(".onRelease()");
    expect(up[0]).not.toContain("setTimeout");
    expect(up[0]).not.toContain("this._pullEngaged = false;\n      this.edgeTop.onRelease();\n      this.edgeBottom.onRelease();\n      this._ensureRaf();\n      return;\n    }\n    this._armIdleRelease");
  });
});

describe("⑤ 清空全部回桌面复位 — 空白壁纸闪现根治", () => {
  const aw = read("aosp-desktop/js/app-window.js");
  const ra = read("aosp-desktop/js/recent-apps.js");

  it("restoreDesktopAfterBatchClear 导出且复位项与 finishAnim 同源", () => {
    expect(aw).toContain("export function restoreDesktopAfterBatchClear()");
    expect(aw).toMatch(/restoreDesktopAfterBatchClear\(\) \{[\s\S]*?desktop\.style\.transform = ''/);
    expect(aw).toMatch(/restoreDesktopAfterBatchClear\(\) \{[\s\S]*?hideDesktopBlur\(\)/);
    expect(aw).toMatch(/restoreDesktopAfterBatchClear\(\) \{[\s\S]*?launch-hidden[\s\S]*?visibility = ''/);
    expect(aw).toMatch(/restoreDesktopAfterBatchClear\(\) \{[\s\S]*?clearRadialField\(\)/);
  });

  it("清空全部编排收尾调用复位（closeRecentApps 之后）", () => {
    const seg = ra.match(/closeRecentApps\(\);[\s\S]*?restoreDesktopAfterBatchClear/);
    expect(seg).toBeTruthy();
    expect(ra).toContain("import { restoreDesktopAfterBatchClear } from './app-window.js'");
  });
});

describe("⑥ 通知卡滑移阻尼 — 不再能拖出屏幕任意远", () => {
  const src = read("aosp-desktop/js/notifications.js");

  it("onMove 滑移带外 0.35 阻尼（可视拖距钳 ±220px）", () => {
    expect(src).toMatch(/v7\.48：滑移阻尼上限[\s\S]*?0\.35/);
    expect(src).toContain("const damp = 160 + (Math.abs(raw) - 160) * 0.35;");
  });
});

describe("⑦ SW 版本推进", () => {
  it("sw.js VERSION 为 __SW_VERSION__ 占位", () => {
    expect(read("sw.js")).toContain("const VERSION = '__SW_VERSION__';");
  });
});
