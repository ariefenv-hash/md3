// ==================== stt.js — 语音转文字第二页壳定义（已并入 recorder 户口） ====================
// 2026-12-13 实测收敛：本文件保留为真身页壳单源，由 apps/recorder.js 第二页引用，
// 但不再进 apps-data.js 独立户口；旧 appId 'stt' 由 app-host-alias.js 归一到 recorder:1。
// #12 P1 第四位：Web Speech API 原生实时听写（零第三方 AI 修正——nightsky
// pollinations 外发反例根除；标点本地停顿规则）。纯函数在 js/stt-core.js
// （vitest 锚），页面侧 apps/stt/ 只做接线。

import { iframeAppContent } from '../iframe-app.js';

export default {
  id: 'stt',
  name: '语音转文字',
  pages: [
    {
      title: '语音转文字',
      content: iframeAppContent('apps/stt/index.html'),
    },
  ],
};
