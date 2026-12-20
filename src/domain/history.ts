import { daysBetween } from './dates';
import { normalizeName, sameName } from './names';
import { setOutcome, topSet, worstOutcome } from './setRules';
import type { BandRef, ExerciseEntry, Feel, Outcome, Plan, Session, SetRecord } from './types';

export interface HistoryPoint {
  sessionId: string; date: string; total: number; outcome: Outcome; feel: Feel | null; sets: SetRecord[];
  /** 从这次起换了练法 */
  variantStart: boolean;
}

const DAY = 86400000;

/**
 * 一次训练里一个动作的结果：各组里最差的那个。
 * 动作已经练完（或训练已结束）时，计划里没做的组算“没做满”；还在练的动作只看做完的组。
 */
export function entryOutcome(entry: ExerciseEntry): Outcome | null {
  const done = entry.sets.filter(s => s.done).map(s => setOutcome(s, entry.reps));
  if (!done.length) return null;
  const quit = entry.status === 'finished' && entry.sets.some(s => !s.done && !s.added);
  return worstOutcome(quit ? [...done, 'miss'] : done);
}

/** 每次训练一个点，取那次最重的一组；按日期升序 */
export function historyPoints(sessions: Session[], name: string, range: 'm1' | 'm3' | 'all', today: string): HistoryPoint[] {
  const limit = range === 'm1' ? 30 : range === 'm3' ? 90 : Infinity;
  const out: (HistoryPoint & { at: number })[] = [];
  for (const s of sessions) {
    if (daysBetween(s.date, today) > limit) continue;
    const entry = s.entries.find(e => sameName(e.name, name) && e.sets.some(x => x.done));
    if (!entry) continue;
    const top = topSet(entry);
    const outcome = entryOutcome(entry);
    if (!top || !top.load || !outcome) continue;
    out.push({
      sessionId: s.id, date: s.date, total: top.load.total, outcome, feel: entry.feel,
      sets: entry.sets.filter(x => x.done), variantStart: entry.variantStart === true, at: s.startedAt,
    });
  }
  return out
    .sort((a, b) => (a.date === b.date ? a.at - b.at : a.date < b.date ? -1 : 1))
    .map(({ at: _at, ...p }) => p);
}

/** 现在这种练法从第几个点开始：最后一个带“换练法”标记的点（第一个点上的标记不算），没有就是 0 */
export function variantFrom(points: HistoryPoint[]): number {
  for (let i = points.length - 1; i > 0; i--) if (points[i].variantStart) return i;
  return 0;
}

/** 最近练过的几次（至少做完一组的训练），新的在前；strip 是每个做过的动作的最差结果 */
export function recentSessions(sessions: Session[], n: number): { session: Session; strip: Outcome[] }[] {
  return sessions
    .filter(s => s.entries.some(e => e.sets.some(x => x.done)))
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, n)
    .map(session => ({
      session,
      strip: session.entries.map(entryOutcome).filter((o): o is Outcome => o !== null),
    }));
}

export function activeSession(sessions: Session[]): Session | null {
  let best: Session | null = null;
  for (const s of sessions) if (s.status === 'active' && (!best || s.startedAt > best.startedAt)) best = s;
  return best;
}

/** 从没导出过，或超过 14 天 */
export function backupDue(lastExportAt: number | null, now: number): boolean {
  return lastExportAt === null || now - lastExportAt > 14 * DAY;
}

/** 历史画面左边的分组：正在用的计划（按字母）、留档的（新的在前）、计划里已经没有的旧动作 */
export function exerciseNames(plans: Plan[], sessions: Session[] = []): { planLetter: string; planName: string; archived: boolean; names: string[] }[] {
  const active = plans.filter(p => !p.archived).sort((a, b) => a.letter.localeCompare(b.letter));
  const archived = plans.filter(p => p.archived).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));
  const groups = [...active, ...archived].map(p => ({
    planLetter: p.letter, planName: p.name, archived: p.archived, names: p.exercises.map(e => normalizeName(e.name)),
  }));
  const known = new Set(groups.flatMap(g => g.names));
  const others: string[] = [];
  for (const s of [...sessions].sort((a, b) => b.startedAt - a.startedAt)) {
    for (const e of s.entries) {
      const n = normalizeName(e.name);
      if (!known.has(n) && !others.includes(n) && e.sets.some(x => x.done)) others.push(n);
    }
  }
  if (others.length) groups.push({ planLetter: '', planName: '其他', archived: true, names: others });
  return groups;
}

/** 这个动作以前用过的弹力绳组合：新到旧，去重，最多 n 个 */
export function bandCombos(sessions: Session[], name: string, n: number): BandRef[][] {
  const out: BandRef[][] = [];
  const seen = new Set<string>();
  for (const s of [...sessions].sort((a, b) => b.startedAt - a.startedAt)) {
    for (const e of s.entries) {
      if (!sameName(e.name, name)) continue;
      for (const set of e.sets) {
        if (!set.done || !set.load || set.load.kind !== 'band' || !set.load.bands.length) continue;
        const key = set.load.bands.map(b => b.id).sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(set.load.bands);
        if (out.length >= n) return out;
      }
    }
  }
  return out;
}
