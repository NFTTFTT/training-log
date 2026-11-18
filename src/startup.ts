import { activeSession } from './domain/history';
import type { Session } from './domain/types';
import { parseHash, type Route } from './router';

const RESUME_WINDOW_MS = 12 * 3600000;

/**
 * 冷启动（App 被关掉后重新打开，Chrome 会打开主菜单）时：如果有 12 小时内开始、还没练完的训练，
 * 直接回到那次训练，停在原来的动作和组上（设计文档 8.8）。网址里已经是别的画面时不动。
 */
export function resumeRoute(hash: string, sessions: Session[], now: number): Route | null {
  if (parseHash(hash).name !== 'home' || hash.replace(/^#\/?/, '') !== '') return null;
  const active = activeSession(sessions);
  if (!active || now - active.startedAt > RESUME_WINDOW_MS) return null;
  return { name: 'train', sessionId: active.id };
}
