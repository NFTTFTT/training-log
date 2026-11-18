import { fitLoad } from './load';
import { sameName } from './names';
import { emptySet } from './setRules';
import type { Equipment, ExerciseEntry, ExerciseTemplate, Load, Session, SetRecord } from './types';

/**
 * “上次”：在这次训练之前，这个动作（按名字找）至少做完了一组的最近一次训练。
 */
export function findReference(
  sessions: Session[], name: string, current: Pick<Session, 'id' | 'startedAt'>,
): { session: Session; entry: ExerciseEntry } | null {
  const earlier = sessions
    .filter(s => s.id !== current.id && s.startedAt < current.startedAt)
    .sort((a, b) => b.startedAt - a.startedAt);
  for (const session of earlier) {
    const entry = session.entries.find(e => sameName(e.name, name) && e.sets.some(x => x.done));
    if (entry) return { session, entry };
  }
  return null;
}

/** 上次每组的负荷；没做的组按上次最后一个做完的组 */
function referenceLoads(ref: ExerciseEntry): Load[] {
  const doneLoads = ref.sets.filter(s => s.done && s.load).map(s => s.load as Load);
  const lastDone = doneLoads[doneLoads.length - 1];
  return ref.sets.map(s => (s.done && s.load ? s.load : lastDone));
}

/** 按“上次”的记录和那次定的目标预填（设计文档 8.5） */
export function prefillSets(t: Pick<ExerciseTemplate, 'sets' | 'reps'>, ref: ExerciseEntry | null, eq: Equipment): SetRecord[] {
  const n = Math.max(0, t.sets);
  if (!ref) return Array.from({ length: n }, () => emptySet(null, t.reps));
  const loads = referenceLoads(ref);
  if (!loads.length || loads[0] === undefined) return Array.from({ length: n }, () => emptySet(null, t.reps));
  const base = (k: number): Load => (k < loads.length ? loads[k] : loads[loads.length - 1]);
  const goal = ref.goal;
  const planned = (k: number): Load => {
    if (!goal || !goal.target) return base(k);
    if (goal.type === 'all') return goal.target;
    if (goal.type === 'mid') {
      const start = Math.min(Math.max(1, goal.startSet ?? 1), n);
      return k >= start - 1 ? goal.target : base(k);
    }
    return base(k);
  };
  return Array.from({ length: n }, (_, k) => {
    const fitted = fitLoad(planned(k), eq);
    return { ...emptySet(fitted.load, t.reps), note: fitted.note };
  });
}
