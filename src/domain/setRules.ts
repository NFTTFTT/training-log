import type { ExerciseEntry, Load, Outcome, SetRecord } from './types';

function validRp(reps: number, rpAfter: number[]): number[] {
  return [...new Set(rpAfter)].filter(r => r >= 1 && r < reps).sort((a, b) => a - b);
}

/** 15 次、RP 在 8 和 12 之后 → [8, 4, 3] */
export function segments(reps: number, rpAfter: number[]): number[] {
  const out: number[] = [];
  let prev = 0;
  for (const r of validRp(reps, rpAfter)) { out.push(r - prev); prev = r; }
  out.push(reps - prev);
  return out;
}

/** '12‖3'，没有 RP 时 '15' */
export function segmentsText(reps: number, rpAfter: number[]): string {
  return segments(reps, rpAfter).join('‖');
}

/** 绿：次数够、目标次数之前没 RP、没借力；黄：次数够但目标次数之前 RP 或借力；红：次数不够 */
export function setOutcome(s: Pick<SetRecord, 'reps' | 'rpAfter' | 'flags'>, target: number): Outcome {
  if (s.reps < target) return 'miss';
  if (validRp(s.reps, s.rpAfter).some(r => r < target) || s.flags.cheat) return 'rp';
  return 'ok';
}

const RANK: Record<Outcome, number> = { ok: 0, rp: 1, miss: 2 };

export function worstOutcome(list: Outcome[]): Outcome | null {
  if (!list.length) return null;
  return list.reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
}

/** 最重那组：只看做完的正式组；“辅助减重”的弹力绳取总拉力最小的 */
export function topSet(entry: ExerciseEntry): SetRecord | null {
  const done = entry.sets.filter((s): s is SetRecord & { load: Load } => s.done && s.load !== null);
  if (!done.length) return null;
  const assist = entry.equipment === 'band' && entry.bandUse === 'assist';
  return done.reduce((best, s) => (assist ? s.load.total < best.load.total : s.load.total > best.load.total) ? s : best);
}

export function emptySet(load: Load | null, reps: number): SetRecord {
  return {
    load, reps, rpAfter: [],
    flags: { failure: false, cheat: false, pain: false, painPart: null },
    drops: [], done: false, added: false, note: null,
  };
}
