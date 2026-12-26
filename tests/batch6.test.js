// ==================== batch6.test.js — #181 第六批整改：flow11 六条准入 v11.22 ====================
//
// 覆盖（R66 窗加餐同域顺延 #192 规则，渐进累计 7/13）：
//   · flow11 令牌化收尾（非棋子类裸色：--fl-track 轨道；§7.27 去高光后 --fl-highlight 与 board 白 inset 退役；
//     棋子身份色板按 #181 ②口径豁免保留——头注声明在录）
//   · 响应式：@media 400px 手机紧凑 + 760px 平板真分栏（grid 1fr/300px 左主操作右面板，手机 flex 零变化）
//   · SDK：notify（破纪录/奇点圣晶低频语义）+ VFS /documents/flow11-history.json 最近 20 条镜像
//     （fs.write Promise 形态 + fsAvailable 守卫降级零炸）+ sysAvail 双守卫
//   · 形态语言：音效音量带手柄 .mdslider（--p 同步 + localStorage flow11-vol-v1 持久化 reload 回填（v11.50 #283 批2 收编 aosp-desktop:flow11-vol-v1）+
//     SoundEngine gain 乘算三 play 方法）+ pressRipple 整排联动（mode-pills/crafting-chips/powerups-bar
//     三排事件委托 + pointerup/cancel/leave 三释放 + 距离衰减）
//   · 回归锚：连接消除核心（canConnectGems 万能/炸弹/激光/2X 任意连）+ 道具持久化键
//     flow11_powerups + 最高分键 flow11_best（两键 v11.50 #283 批2 收编 aosp-desktop:flow11-*）+ 模式四档 + v7.45 定高让位链路零变化
//   · 准入门：ADMITTED_APPS 扩至 11 应用（+flow11）

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HTML = readFileSync(join(ROOT, 'aosp-desktop/apps/flow11/index.html'), 'utf-8');
const VITE = readFileSync(join(ROOT, 'vite.config.js'), 'utf-8');

describe('v11.22 #181 第六批 flow11：令牌化收尾（非棋子类裸色）', () => {
  it('§7.27 去高光后：--fl-track 保留，--fl-highlight 与白 inset 高光退役（棋子身份色板豁免声明在录）', () => {
    expect(HTML).toContain('--fl-track: color-mix(in srgb, var(--md-on-surface) 14%, transparent);');
    // 历史 #181/#312 白高光派生链路按 §7.27「去高光」退役；非空断言改阴性守护，力度不降
    expect(HTML).not.toContain('--fl-highlight: color-mix');
    expect(HTML).not.toContain('inset 0 2px 4px color-mix(in srgb, var(--md-surface-bright) 65%, transparent);');
    expect(HTML).not.toContain('inset 0 2px 4px rgba(255, 255, 255, 0.6)');
    // 球体白高光点 / 选中白光晕 / 立体双内阴影 / 金色 drop-shadow 一律去高光
    expect(HTML).not.toContain('.gem::after {'); // 注释可提及，CSS 规则块须退役
    expect(HTML).not.toContain('0 0 18px rgba(255, 255, 255, 0.95)');
    expect(HTML).not.toContain('inset 0 2px 4px rgba(255, 255, 255, 0.5)');
    expect(HTML).not.toContain('drop-shadow(0 0 4px rgba(245, 158, 11, 0.3))');
    expect(HTML).toContain('§7.27 去高光');
    // 选中态改 M3 主色状态环（扁平但可辨）
    expect(HTML).toContain('0 0 0 3px var(--md-primary, #a8c7fa)');
    // #181 ②豁免口径声明（棋子身份色板不机械化替换，零改动）
    expect(HTML).toContain('#181 ②豁免口径：棋子身份色板');
  });
});

describe('v11.22 #181 第六批 flow11：响应式 + 760px 平板真分栏', () => {
  it('@media 400px 紧凑 + 760px grid 两列（左主操作右常驻面板，手机 flex 零变化）', () => {
    expect(HTML).toMatch(/@media \(max-width: 400px\) \{/);
    expect(HTML).toMatch(/@media \(min-width: 760px\) \{/);
    expect(HTML).toMatch(/\.game-container \{\s*\n\s*max-width: 880px;\s*\n\s*display: grid;\s*\n\s*grid-template-columns: 1fr 300px;/);
    // 左列四区纵向定位（header/target/board/powerups）
    expect(HTML).toContain('.header { grid-column: 1; grid-row: 1; }');
    expect(HTML).toContain('.board-wrapper { grid-column: 1; grid-row: 3; }');
    expect(HTML).toContain('.powerups-bar { grid-column: 1; grid-row: 4; }');
    // 右列常驻面板（vol + crafting 纵向铺开）
    expect(HTML).toContain('.vol-row { grid-column: 2; grid-row: 1; }');
    expect(HTML).toMatch(/\.special-crafting-bar \{\s*\n\s*grid-column: 2;\s*\n\s*grid-row: 2 \/ -1;/);
    expect(HTML).toContain('flex-direction: column;\n        overflow-x: visible;');
    // 手机态零变化锚：基础 .game-container 保持 flex column
    expect(HTML).toMatch(/\.game-container \{\s*\n\s*width: 100%;\s*\n\s*max-width: 420px;[\s\S]*?display: flex;\s*\n\s*flex-direction: column;/);
  });
});

describe('v11.22 #181 第六批 flow11：SDK 双通道（notify + VFS 历史镜像）', () => {
  it('sysAvail/fsAvail 守卫 + notify 低频两事件（破纪录/奇点圣晶）', () => {
    expect(HTML).toContain("!!(window.__system && window.__system.notify)");
    expect(HTML).toContain("try { window.__system.notify({ title: title, body: body }); } catch (err)");
    expect(HTML).toContain("pushNotify('新纪录', 'FLOW 11：' + score + ' 分')");
    expect(HTML).toContain("pushNotify('奇点圣晶', '合成了终极圣晶 FLOW 11！')");
  });
  it('VFS /documents/flow11-history.json 最近 20 条镜像 + fs.write Promise 降级 + 三落点', () => {
    expect(HTML).toContain("'/documents/flow11-history.json'");
    expect(HTML).toContain('FLOW_HISTORY_CAP = 20');
    expect(HTML).toContain('.catch(function () {})');
    expect(HTML).toMatch(/recordFlowHistory\('record'\)/);
    expect(HTML).toMatch(/recordFlowHistory\('singularity'\)/);
    expect(HTML).toMatch(/recordFlowHistory\('session-end'\)/);
    // session-end 免噪声守卫（零分/首局不落）
    expect(HTML).toContain('if (score > 0) recordFlowHistory(\'session-end\');');
  });
});

describe('v11.22 #181 第六批 flow11：形态语言（带手柄 + 整排联动）', () => {
  it('音效音量带手柄 .mdslider：--p 同步 + flow11-vol-v1 持久化（v11.50 #283 批2 收编 aosp-desktop:flow11-vol-v1）+ SoundEngine gain 乘算三 play', () => {
    expect(HTML).toContain('class="mdslider" id="flowVol"');
    expect(HTML).toContain("volEl.style.setProperty('--p', clamped + '%')");
    expect(HTML).toContain("localStorage.getItem(FLOW_VOL_KEY)");
    expect(HTML).toContain("localStorage.setItem(FLOW_VOL_KEY, String(clamped))");
    expect(HTML).toContain('volFactor() { return Math.max(0, Math.min(1, this.volume)); }');
    expect(HTML).toContain('0.12 * this.volFactor()');
    expect(HTML).toContain('0.2 * this.volFactor()');
    expect(HTML).toContain('0.15 * this.volFactor()');
  });
  it('pressRipple 三排事件委托 + 三释放 + 距离衰减（240px 步进 0.08）', () => {
    expect(HTML).toContain("document.querySelector('.mode-pills')");
    expect(HTML).toContain("document.querySelector('.crafting-chips')");
    expect(HTML).toContain("document.querySelector('.powerups-bar')");
    expect(HTML).toContain("'pointerup', 'pointercancel', 'pointerleave'");
    expect(HTML).toContain("1 - d / 240");
    expect(HTML).toContain("'scale(' + (1 - 0.08 * k).toFixed(3) + ')'");
  });
});

describe('v11.22 #181 第六批 flow11：回归锚（游戏核心零变化）', () => {
  it('连接消除核心/道具持久化/最高分/模式四档/v7.45 定高让位 零变化', () => {
    // v11.22 #286 十一批：连线判定核上移 __flow11Core（canConnectGems 特殊通配真身改走 core 直连），APP 侧留委托行
    expect(HTML).toContain('<script src="./core.js">');
    expect(HTML).toContain('window.__flow11Core.canConnectGems(lastNode.val, val, currentPath)');
    expect(HTML).toContain('window.__flow11Core.isAdjacent(lastNode.r, lastNode.c, r, c)');
    // 道具余量持久化键（v7.44）与最高分键不动
    expect(HTML).toContain("localStorage.getItem(FLOW_POWERUPS_KEY)");
    expect(HTML).toContain("localStorage.setItem(FLOW_BEST_KEY, bestScore)");
    // 模式四档
    expect(HTML).toContain('data-mode="classic"');
    expect(HTML).toContain('data-mode="expansion"');
    expect(HTML).toContain('data-mode="zen"');
    expect(HTML).toContain('data-mode="rush"');
    // v7.45 定高让位（#5 img2 红框修复）不动
    expect(HTML).toContain('height: 100dvh;');
    expect(HTML).toContain('padding: 10px 14px 66px;');
    // 重力下落与补充核心（本体留 host，仅生成位委托 core）
    expect(HTML).toContain('function applyGravityAndRefill() {');
    expect(HTML).toContain('window.__flow11Core.rollGemLevel(Math.random, currentMode)');
  });
});

describe('v11.22 #228 准入覆盖（全量扫描取代清单制）', () => {
  it('flow11 已由全量扫描自动覆盖（白名单制度在 v11.22 退役）', () => {
    // v11.22 #228 制度性根因修正：ADMITTED_APPS 硬编码白名单已删除（24 应用绕过检查的根因），
    // 改 audit-app-quality.mjs 全量扫描 —— apps/ 落盘即受检，应用 id 不得再硬编码进 vite.config.js
    expect(VITE).not.toContain('ADMITTED_APPS');
    expect(VITE).toContain('audit-app-quality.mjs');
    expect(VITE).toContain('runQualityAudit');
    expect((VITE.match(/'flow11'/g) || []).length).toBe(0); // 全量扫描下零硬编码（旧「清单含 X」断言的语义反转）
  });
});