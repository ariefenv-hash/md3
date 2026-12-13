// ==================== books.js — 图书 + PDF 阅读（iframe 嵌入，合并入口） ====================
// 用户实测收敛：原「图书」与「PDF 阅读」为同域阅读器双入口，合并到同一应用户口，
// 应用内两页切换；apps/pdf/ 真身保留被第二页引用，功能零删减。

import { iframeAppContent } from '../iframe-app.js';

export default {
  id: 'books',
  name: '图书',
  pages: [
    { title: '图书', content: iframeAppContent('apps/books/index.html') },
    { title: 'PDF', content: iframeAppContent('apps/pdf/index.html') },
  ],
};
