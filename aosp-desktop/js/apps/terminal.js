// ==================== terminal.js — 命令行终端 + 压缩解压（iframe 嵌入，合并入口） ====================
// 用户实测收敛：压缩解压降为终端户口下的子页，由 msh 命令行「使唤」；
// apps/archive/ 真身保留被第二页引用，zip 打包/解档能力零删减。

import { iframeAppContent } from '../iframe-app.js';

export default {
  id: 'terminal',
  name: '终端',
  pages: [
    { title: 'TERMINAL', content: iframeAppContent('apps/terminal/index.html') },
    { title: 'ARCHIVE', content: iframeAppContent('apps/archive/index.html') },
  ],
};
