// ==================== app-host-alias.js — 合并户口深链别名（单一真源） ====================
// 实测收敛批次（图书+PDF / 终端+压缩解压 / 代码编辑器+Python / 录音机+语音转文字）
// 把「撤掉独立户口、真身当宿主第二页」后的旧 appId 映射到 { host, pageIdx }。
// 用途：openAppById 深链、__system.openApp 终端命令、emitToApp 运行时投递全部先过此表，
// 避免旧深链（open stt / zip / python / pdf）在合并后静默失效或打开错误首页。
// 纪律：只登记已实际合并的四组，零猜测、零通配符；宿主自身 id 返回 null。

const MERGED_HOSTS = Object.freeze({
  pdf: { host: 'books', pageIdx: 1 },
  zip: { host: 'terminal', pageIdx: 1 },
  archive: { host: 'terminal', pageIdx: 1 },
  python: { host: 'code-editor', pageIdx: 1 },
  stt: { host: 'recorder', pageIdx: 1 },
});

/** @returns {{host: string, pageIdx: number}|null} */
export function resolveAppHost(appId) {
  if (!appId || typeof appId !== 'string') return null;
  return MERGED_HOSTS[appId] || null;
}

/** 深链/投递目标归一化：旧 id → 宿主 id；未登记原样返回 */
export function hostAppId(appId) {
  const m = resolveAppHost(appId);
  return m ? m.host : appId;
}

export const MERGED_HOST_TABLE = MERGED_HOSTS;
