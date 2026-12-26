// ==================== batch3.test.js — #181 第三批整改（#179 六条准入 · 历史遗留渐进 4/13） v11.22 ====================
//
// 覆盖（#179 六条 × contacts / dice 两应用 + 构建期 lint 清单扩至 8 应用）：
//   · contacts：六条静态锚（令牌既有达标/@media/760px body grid 左列表右详情面板/VFS 备份+notify+openApp 保留/
//     列表密度带手柄滑条/卡片纵向按压联动）+ 既有逻辑零破坏
//   · dice：六条静态锚（令牌/@media/760px 面板分栏 canvas 物理舞台零风险/VFS 历史/
//     物理参数滑条 mdslider 升级 + --p 同步/骰型 chip 整排联动）+ 既有逻辑零破坏
//   · 回归：contacts 卡片点击呼叫链/表单提交链零变化；dice init 序列/物理参数应用零变化

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');

const CONTACTS = read('aosp-desktop/apps/contacts/index.html');
const DICE = read('aosp-desktop/apps/dice/index.html');
const VITE_CFG = read('vite.config.js');

const count = (src, re) => (src.match(re) || []).length;

describe('v11.22 #181 第三批 contacts：#179 六条准入整改', () => {
  it('准入①②：令牌既有达标 + @media 两断点', () => {
    expect(count(CONTACTS, /var\(--md-/g)).toBeGreaterThanOrEqual(10);
    expect(count(CONTACTS, /@media/g)).toBeGreaterThanOrEqual(2);
    expect(count(CONTACTS, /min-width:\s*760px/g)).toBeGreaterThanOrEqual(1);
    expect(count(CONTACTS, /max-width:\s*400px/g)).toBeGreaterThanOrEqual(1);
  });
  it('准入③：平板分栏 —— body grid 左列表右详情面板（手机态 display:none 零变化）', () => {
    expect(CONTACTS).toMatch(/body\s*{\s*display:\s*grid;\s*grid-template-columns:\s*1fr 340px/);
    expect(CONTACTS).toMatch(/#detailPane\s*{\s*display:\s*none/);
    expect(CONTACTS).toMatch(/id="detailPane"/);
    expect(CONTACTS).toMatch(/grid-row:\s*1\s*\/\s*-1/);
    expect(CONTACTS).toMatch(/function renderDetail\(/);
    expect(CONTACTS).toMatch(/isWide\(\)/);
  });
  it('准入④：SDK —— VFS 备份镜像 + notify 新增联系人 + openApp 深链保留', () => {
    expect(CONTACTS).toMatch(/contacts-backup\.json/);
    expect(CONTACTS).toMatch(/__system\.fs\.write/);
    expect(CONTACTS).toMatch(/__system\.notify/);
    expect(CONTACTS).toMatch(/S\.openApp\('phone'/);   // v7.19 既有接入保留（const S = window.__system 别名）
  });
  it('§7.34 滑块滥用退役：密度滑条为展示组件而设、无实际用途，控件/落盘键/乘算链零残留', () => {
    // 零断言删除、零阈值放宽：原准入⑤五条阳性锚换成退役口径的阴性守护 + 形态语言阳性替代锚
    expect(CONTACTS).not.toMatch(/type="range"/);          // 应用内零滑块
    expect(CONTACTS).not.toMatch(/id="densitySlider"/);
    expect(CONTACTS).not.toMatch(/contacts-density-v1/);
    expect(CONTACTS).not.toMatch(/--density-scale/);
    expect(CONTACTS).not.toMatch(/idle-slider/);
    expect(CONTACTS).toContain('padding: 12px 16px;');     // 密度乘算回落到标准固定值
    expect(CONTACTS).toContain('function pressRippleCards('); // 形态语言锚由真实按压联动承担
  });
  it('准入⑤：联系人卡片纵向按压联动（pressRipple Y 轴让位版 + 事件委托）', () => {
    expect(CONTACTS).toMatch(/function pressRippleCards\(/);
    expect(CONTACTS).toMatch(/function releaseRippleCards\(/);
    expect(CONTACTS).toMatch(/closest\('#list \.card'\)/);
    expect(CONTACTS).toMatch(/translateY/);          // 纵向列表 → Y 轴让位
  });
  it('回归：呼叫链/表单链/存储键零变化', () => {
    expect(CONTACTS).toMatch(/card\.addEventListener\('click', \(\) => \{/);
    expect(CONTACTS).toMatch(/linkAction\('call'\)/);
    expect(CONTACTS).toMatch(/\$form\.addEventListener\('submit'/);
    expect(CONTACTS).toMatch(/toast\(editId \? '已更新' : '已保存'\)/);
  });
});

describe('v11.22 #181 第三批 dice：#179 六条准入整改', () => {
  it('准入①②：令牌既有达标 + @media 两断点', () => {
    expect(count(DICE, /var\(--md-/g)).toBeGreaterThanOrEqual(10);
    expect(count(DICE, /@media/g)).toBeGreaterThanOrEqual(2);
    expect(count(DICE, /min-width:\s*760px/g)).toBeGreaterThanOrEqual(1);
    expect(count(DICE, /max-width:\s*400px/g)).toBeGreaterThanOrEqual(1);
  });
  it('准入③：面板分栏 —— 760px 设置/统计屏右侧常驻（canvas 3D 物理舞台全屏零风险）', () => {
    expect(DICE).toMatch(/\.modal-screen\s*{\s*place-items:\s*end center;\s*grid-template-columns:\s*380px 1fr/);
    expect(DICE).toMatch(/\.modal-screen \.vintage-panel\s*{\s*grid-column:\s*1/);
  });
  it('准入④：SDK —— 掷骰历史镜像 VFS + fsAvailable 守卫', () => {
    expect(DICE).toMatch(/dice-history\.json/);
    expect(DICE).toMatch(/__system\.fs\.write/);
    expect(DICE).toMatch(/window\.__system && window\.__system\.fs/);
  });
  it('准入⑤：物理参数滑条 mdslider 升级 + --p 同步（重力 20–100/弹性 0–0.8）', () => {
    expect(count(DICE, /mdslider/g)).toBeGreaterThanOrEqual(2);
    expect(DICE).toMatch(/class="mdslider" id="param-gravity"/); // v11.22 #227 单源化：custom-slider 死类随本地 CSS 清除
    expect(DICE).toMatch(/class="mdslider" id="param-bounciness"/);
    expect(DICE).toMatch(/gEl\.style\.setProperty\('--p'/);
    expect(DICE).toMatch(/bEl\.style\.setProperty\('--p'/);
  });
  it('准入⑤：骰型 chip 整排按压联动（type-chip-row 事件委托，不碰设置屏同 class 按钮）', () => {
    expect(DICE).toMatch(/type-segmented type-chip-row/);
    expect(DICE).toMatch(/function pressRippleChips\(/);
    expect(DICE).toMatch(/closest\('\.type-chip-row \.type-btn'\)/);
  });
  it('回归：init 序列/物理应用/统计键零变化', () => {
    expect(DICE).toMatch(/setupArena\(\); updateFixedCamera\(\); initParticles\(\); initMotionDetection\(\); loadStats\(\); updateSettings\(\); updateHudBadge\(\); spawnDice\(\);/);
    expect(DICE).toMatch(/state\.world\.gravity\.set\(0, -config\.gravity, 0\); state\.contactMaterial\.restitution = config\.bounciness;/);
    expect(DICE).toMatch(/localStorage\.setItem\(STATS_KEY, JSON\.stringify\(state\.stats\)\)/); // v11.50 #283 批2：dice_lab_stats 收编 aosp-desktop:dice-lab-stats（常量 STATS_KEY+迁移 IIFE）
  });
});

describe('v11.22 #181 准入 lint 清单（vite.config.js，v11.22 起包含语义扩容不破）', () => {
    it('contacts / dice 已由全量扫描自动覆盖（白名单制度在 v11.22 退役）', () => {
    // v11.22 #228 制度性根因修正：ADMITTED_APPS 硬编码白名单已删除（24 应用绕过检查的根因），
    // 改 audit-app-quality.mjs 全量扫描 —— apps/ 落盘即受检，应用 id 不得再硬编码进 vite.config.js
    expect(VITE_CFG).not.toContain('ADMITTED_APPS');
    expect(VITE_CFG).toContain('audit-app-quality.mjs');
    expect(VITE_CFG).toContain('runQualityAudit');
    expect((VITE_CFG.match(/'contacts'|'dice'/g) || []).length).toBe(0); // 全量扫描下零硬编码（旧「清单含 X」断言的语义反转）
  });});
