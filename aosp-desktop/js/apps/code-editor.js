// ==================== code-editor.js — 代码编辑器 + Python REPL（iframe 嵌入，合并入口） ====================
// 用户实测收敛：两个「写代码」入口合并，共用语言底座；
// apps/python/ 真身保留被第二页引用，Pyodide 懒加载 REPL 零删减。

import { iframeAppContent } from '../iframe-app.js';

export default {
  id: 'code-editor',
  name: '代码编辑器',
  pages: [
    { title: '代码编辑器', content: iframeAppContent('apps/code-editor/index.html') },
    { title: 'PYTHON', content: iframeAppContent('apps/python/index.html') },
  ],
};
