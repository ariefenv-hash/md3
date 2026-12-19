// ==================== stt.js — 语音转文字第二页壳（已并入 recorder 户口） ====================
// 2026-12-13 实测收敛：本文件保留为真身页壳单源，由 apps/recorder.js 第二页引用，
// 但不再进 apps-data.js 独立户口；旧 appId 'stt' 由 app-host-alias.js 归一到 recorder:1。

import { iframeAppContent } from '../iframe-app.js';

export const sttPage = {
  title: '语音转文字',
  content: iframeAppContent('apps/stt/index.html'),
};

export default {
  id: 'stt',
  name: '语音转文字',
  pages: [sttPage],
};
