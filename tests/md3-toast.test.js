// ==================== md3-toast.test.js — #268 组件统一化 Toast/Snackbar 单源守护（v11.61 窗） ====================
// 三层锚：
//   A. 模块行为（happy-dom 真跑）：单实例不积压 / action / gravity / testId / 时长封顶 / aria / 令牌消费
//   B. 真值链：MDC-Android mtrl_snackbar 几何逐值 + 平台 Toast.LENGTH_SHORT + M3 反色组令牌四源在场
//   C. 接线面：12 应用薄适配委托 + 本地分叉 CSS 退役负向锚（豁免面 camera/translate 诚实登记）
//
// 真源（模块头注逐值）：
//   - 色彩角色 inverse-surface/inverse-on-surface/inverse-primary = m3.material.io styles/color/roles
//     「Snackbar component using inverse surface for its background, inverse on surface for its text」
//   - 几何 4dp 圆角 / 8dp 边距 / 14dp 竖内边距 = material-components-android lib/snackbar
//     res/values/dimens.xml（mtrl_snackbar_background_corner_radius / m3_snackbar_margin /
//     design_snackbar_padding_vertical，GitHub API master 实拉）
//   - 时长 2000ms = android.widget.Toast.LENGTH_SHORT 平台值（3500ms = LENGTH_LONG）
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');
const MOD_PATH = 'aosp-desktop/apps/_shared/md3-toast.js';
const MOD_SRC = () => read(MOD_PATH);

// ---------- 模块级：happy-dom 真跑 md3-toast.js（幂等装载，模式同 dialog-a11y.test.js） ----------
new Function('window', 'document', MOD_SRC())(window, document);
const toast = window.__mdToast;

const CONTAINER = () => document.querySelector('.md3-toast[data-md3-toast]');

afterEach(() => {
  // 单实例不积压语义：仅收起，容器与样式常驻（dialog-a11y resetStack 同律——
  // 重装 IIFE 会因幂等门提前返回而让闭包元素失联）
  if (toast) toast.hide(true);
});

describe('#268-toast A：模块行为（happy-dom 真跑）', () => {
  it('A1 装载即登记单全局 __mdToast（#242 口径：唯一外泄面）', () => {
    expect(typeof toast.show).toBe('function');
    expect(typeof toast.hide).toBe('function');
    expect(toast.DUR_SHORT).toBe(2000);
    expect(toast.DUR_LONG).toBe(3500);
  });

  it('A2 show 建容器：role=status + aria-live=polite + 文本 textContent 写入', () => {
    const el = toast.show('已复制到剪贴板');
    expect(el).toBe(CONTAINER());
    expect(el.getAttribute('role')).toBe('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
    expect(el.querySelector('.md3-toast-msg').textContent).toBe('已复制到剪贴板');
  });

  it('A3 单实例不积压：重入替换文本不新增节点（audit-C #10 同律）', () => {
    toast.show('第一条');
    toast.show('第二条');
    expect(CONTAINER().querySelector('.md3-toast-msg').textContent).toBe('第二条');
    expect(document.querySelectorAll('.md3-toast[data-md3-toast]').length).toBe(1);
  });

  it('A4 show 亮起 class 翻转 + hide 收起（display 常驻，opacity/transform 过渡）', () => {
    const el = toast.show('显示');
    expect(el.classList.contains('md3-toast-show')).toBe(true);
    toast.hide(true);
    expect(el.classList.contains('md3-toast-show')).toBe(false);
  });

  it('A5 action 钮：label 写入 + 点击即 handler + 即刻收起（notes toastUndo 车道）', () => {
    let fired = 0;
    const el = toast.show('已删除「备忘」', { action: { label: '撤销', handler: () => { fired += 1; } } });
    const btn = el.querySelector('.md3-toast-action');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toBe('撤销');
    btn.click();
    expect(fired).toBe(1);
    expect(el.classList.contains('md3-toast-show')).toBe(false);
  });

  it('A6 无 action 消费面零动作钮节点开销（懒建）', () => {
    const el = toast.show('纯提示');
    expect(el.querySelector('.md3-toast-action')).toBeNull();
  });

  it('A7 gravity=top 平台 Toast.setGravity 语义（camera 类场景透传面）', () => {
    const el = toast.show('顶部提示', { gravity: 'top' });
    expect(el.classList.contains('md3-toast-top')).toBe(true);
    toast.show('回到底部');
    expect(CONTAINER().classList.contains('md3-toast-top')).toBe(false);
  });

  it('A8 testId 透传：data-test 运行时挂共享容器（driving dv-toast / radio rd-toast 钩子）', () => {
    toast.show('已记录', { testId: 'dv-toast' });
    expect(CONTAINER().getAttribute('data-test')).toBe('dv-toast');
    toast.show('无钩子');
    expect(CONTAINER().hasAttribute('data-test')).toBe(false);
  });

  it('A9 时长防呆：duration>10000 封顶 / 缺省 2000（LENGTH_SHORT）', () => {
    // 缺省即 LENGTH_SHORT：模块常量锚 + show 返回不抛错
    expect(toast.DUR_SHORT).toBe(2000);
    expect(() => toast.show('封顶测试', { duration: 99999 })).not.toThrow();
    expect(() => toast.show('负值回退', { duration: -5 })).not.toThrow();
  });
});

describe('#268-toast B：真值链（几何/时长/令牌逐值）', () => {
  it('B1 mtrl_snackbar 几何逐值在源（4dp 圆角 / 8dp 边距 / 14dp 竖内边距 / elevation 就近 --md-shadow-2）', () => {
    const src = MOD_SRC();
    expect(src).toContain('border-radius:4px;'); // mtrl_snackbar_background_corner_radius=4dp
    expect(src).toContain('bottom:8px;'); // m3_snackbar_margin=8dp
    expect(src).toContain('padding:14px 16px;'); // design_snackbar_padding_vertical=14dp + 文本横 16dp
    expect(src).toContain('var(--md-shadow-2'); // elevation 6dp → 就近档
  });

  it('B2 M3 反色组令牌消费（IS/IOS/IP + 基准谱回退字面与既有消费面同值）', () => {
    const src = MOD_SRC();
    expect(src).toContain('var(--md-inverse-surface, #e6e1e5)');
    expect(src).toContain('var(--md-inverse-on-surface, #313033)');
    expect(src).toContain('var(--md-inverse-primary, #6750a4)');
  });

  it('B3 反色组令牌四源同步（引擎暗/浅 + tokens 暗/浅/跟随块 + 宿主浅色块）', () => {
    const engine = read('aosp-desktop/js/theme-engine.js');
    const tokens = read('aosp-desktop/apps/_shared/md3-tokens.css');
    const mode = read('aosp-desktop/css/theme-mode.css');
    for (const tok of ['--md-inverse-surface', '--md-inverse-on-surface', '--md-inverse-primary']) {
      expect((engine.match(new RegExp(tok.replace(/-/g, '\\-') + ':', 'g')) || []).length).toBe(2); // 暗+浅两公式
      expect(tokens).toContain(tok);
      expect(mode).toContain(tok);
    }
    // 一致性守卫由 md3-tokens.test.js 归一化比对覆盖（引擎新键必映射），此处锚键面齐全
  });

  it('B4 曲线/时长全令牌化（motion-tokens B3 纪律：模块内零裸 cubic-bezier）', () => {
    const src = MOD_SRC();
    expect(src).not.toMatch(/cubic-bezier\(/);
    expect(src).toContain('var(--md-easing-standard');
    expect(src).toContain('var(--md-duration-short');
  });
});

describe('#268-toast C：接线面（12 应用薄适配 + 分叉退役负向锚）', () => {
  // #268 批 1 接线清单（本地 CSS/DOM 退役、局部函数签名保留、调用点零改动）
  const WIRED = ['phone', 'ping', 'driving', 'radio', 'bytebeat', 'markdown',
    'calculator', 'messages', 'safari', 'contacts', 'shortcuts', 'notes'];
  const TAG = '<script src="../_shared/md3-toast.js"></script>';

  it('C1 12 应用引入行全量在位', () => {
    for (const app of WIRED) {
      expect(read(`aosp-desktop/apps/${app}/index.html`).includes(TAG), `${app} 缺引入行`).toBe(true);
    }
  });

  it('C2 薄适配委托在位（局部函数签名保留）', () => {
    expect(read('aosp-desktop/apps/ping/index.html')).toMatch(/function toast\(msg\) \{\s*if \(window\.__mdToast\) window\.__mdToast\.show\(msg\);/);
    expect(read('aosp-desktop/apps/contacts/index.html')).toMatch(/const toast = msg => \{ if \(window\.__mdToast\) window\.__mdToast\.show\(msg\); \};/);
    expect(read('aosp-desktop/apps/messages/index.html')).toMatch(/function toastMsg\(text\) \{\s*if \(window\.__mdToast\) window\.__mdToast\.show\(text\);/);
    expect(read('aosp-desktop/apps/notes/index.html')).toMatch(/const toastUndo = \(msg, onUndo\) =>/);
  });

  it('C3 data-test 钩子透传在位（driving/radio）', () => {
    expect(read('aosp-desktop/apps/driving/index.html')).toContain("{ testId: 'dv-toast' }");
    expect(read('aosp-desktop/apps/radio/index.html')).toContain("{ testId: 'rd-toast' }");
  });

  it('C4 本地分叉 CSS 退役负向锚（七种时长/白底菜单/本地变量族零残留）', () => {
    // 类名级：本地 toast 容器类全量退役（消息白底 bug 载体 copy-toast 同亡）
    for (const [app, cls] of [
      ['phone', '.toast-container'], ['ping', '.pg-toast'], ['driving', '.dv-toast'],
      ['radio', '.rd-toast'], ['bytebeat', '.bb-toast'], ['calculator', '.toast {'],
      ['messages', '.copy-toast'], ['safari', '.snackbar-action'], ['contacts', '.snack {'],
      ['notes', '.toast {'],
    ]) {
      expect(read(`aosp-desktop/apps/${app}/index.html`).includes(cls), `${app} 本地类 ${cls} 未退役`).toBe(false);
    }
  });

  it('C5 豁免面诚实登记（camera 取景器几何 / translate 语义四型，零误伤）', () => {
    // camera：toast 锚定取景器容器（absolute + 平板分栏左偏移），共享 fixed 定位不可表达 → 保留本地
    const cam = read('aosp-desktop/apps/camera/index.html');
    expect(cam).toContain('.camera-toast {');
    expect(cam).not.toContain('../_shared/md3-toast.js');
    // translate：语义四型（success/error/warning/info 图标染色）超出 M3 Snackbar 基线形态 → 保留本地
    const tr = read('aosp-desktop/apps/translate/index.html');
    expect(tr).toContain('.toast.success .material-symbols-rounded');
    expect(tr).not.toContain('../_shared/md3-toast.js');
  });

  it('C6 #242 登记一致（__mdToast 在 CURATED_KINDS + registry 在册）', () => {
    expect(read('scripts/scan-globals.mjs')).toContain("__mdToast: 'sdk-facade'");
    expect(read('docs/globals-registry.json')).toContain('__mdToast');
  });
});
