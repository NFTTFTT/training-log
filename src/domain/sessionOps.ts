import { nextHeavierCombo, nextLighterCombo, toRef } from './bands';
import { nearestNotAbove, solveBarbell } from './barbell';
import { localDate } from './dates';
import { standardBelow } from './dumbbell';
import { makeBandLoad, makeBarbellLoad, makeDumbbellLoad } from './load';
import { emptySet } from './setRules';
import type {
  DropRecord, Equipment, ExerciseEntry, Feel, Goal, Load, PainPart, Plan, Session, SetRecord,
} from './types';

const MAX_REPS = 30;
const MAX_DROPS = 2;
const DROP_REPS = 8;

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function updateEntry(s: Session, e: number, fn: (entry: ExerciseEntry) => ExerciseEntry): Session {
  const entry = s.entries[e];
  if (!entry) return s;
  const next = fn(entry);
  if (next === entry) return s;
  return { ...s, entries: s.entries.map((x, k) => (k === e ? next : x)) };
}

function updateSet(s: Session, e: number, i: number, fn: (set: SetRecord) => SetRecord): Session {
  return updateEntry(s, e, entry => {
    const set = entry.sets[i];
    if (!set) return entry;
    const next = fn(set);
    if (next === set) return entry;
    return { ...entry, sets: entry.sets.map((x, k) => (k === i ? next : x)) };
  });
}

export function createSession(plan: Plan, now: number): Session {
  return {
    id: newId(),
    planId: plan.id, planLetter: plan.letter, planName: plan.name,
    date: localDate(now), startedAt: now, status: 'active', currentEntry: 0,
    entries: plan.exercises.map(({ sets, ...t }) => ({
      ...t, plannedSets: sets, status: 'pending', sets: [], feel: null, goal: null,
    })),
  };
}

/** 只在 pending 时填入预填的组并改成 active；已经开始的不动 */
export function openEntry(s: Session, e: number, prefill: SetRecord[]): Session {
  return updateEntry(s, e, entry =>
    entry.status === 'pending' ? { ...entry, status: 'active', sets: prefill.map(x => ({ ...x })) } : entry);
}

/** 第一个没做完的组，没有就 -1 */
export function currentSetIndex(entry: ExerciseEntry): number {
  return entry.sets.findIndex(x => !x.done);
}

export function setReps(s: Session, e: number, i: number, reps: number): Session {
  const n = Math.max(1, Math.min(MAX_REPS, Math.round(reps)));
  return updateSet(s, e, i, set => ({ ...set, reps: n, rpAfter: set.rpAfter.filter(r => r < n) }));
}

export function toggleRp(s: Session, e: number, i: number, after: number): Session {
  return updateSet(s, e, i, set => {
    if (!Number.isInteger(after) || after < 1 || after >= set.reps) return set;
    const has = set.rpAfter.includes(after);
    const rpAfter = has ? set.rpAfter.filter(r => r !== after) : [...set.rpAfter, after].sort((a, b) => a - b);
    return { ...set, rpAfter };
  });
}

export function toggleFlag(s: Session, e: number, i: number, flag: 'failure' | 'cheat' | 'pain'): Session {
  return updateSet(s, e, i, set => {
    const on = !set.flags[flag];
    const flags = { ...set.flags, [flag]: on };
    if (flag === 'pain' && !on) flags.painPart = null;
    return { ...set, flags };
  });
}

export function setPainPart(s: Session, e: number, i: number, part: PainPart | null): Session {
  return updateSet(s, e, i, set => ({ ...set, flags: { ...set.flags, pain: part ? true : set.flags.pain, painPart: part } }));
}

/** 递减组默认“轻一档”：杠铃约轻 10 磅，哑铃下一个更轻的刻度，弹力绳换一档（辅助减重换更重的绳） */
function lighterLoad(prev: Load, entry: ExerciseEntry, eq: Equipment): Load {
  switch (prev.kind) {
    case 'barbell': {
      const t = nearestNotAbove(prev.total - 10, eq);
      const side = t === null ? null : solveBarbell(t, prev.perSide, eq);
      return side ? makeBarbellLoad(side, eq) : prev;
    }
    case 'dumbbell': {
      const d = standardBelow(prev.total, eq.dumbbell.dials);
      return d === null ? prev : makeDumbbellLoad(d, d);
    }
    case 'band': {
      const combo = entry.bandUse === 'assist' ? nextHeavierCombo(prev.total, eq.bands) : nextLighterCombo(prev.total, eq.bands);
      return combo ? makeBandLoad(combo.map(toRef)) : prev;
    }
  }
}

export function addDrop(s: Session, e: number, i: number, eq: Equipment): Session {
  const entry = s.entries[e];
  if (!entry) return s;
  return updateSet(s, e, i, set => {
    if (!set.load || set.drops.length >= MAX_DROPS) return set;
    const prev = set.drops.length ? set.drops[set.drops.length - 1].load : set.load;
    return { ...set, drops: [...set.drops, { load: lighterLoad(prev, entry, eq), reps: DROP_REPS }] };
  });
}

export function updateDrop(s: Session, e: number, i: number, d: number, drop: DropRecord): Session {
  return updateSet(s, e, i, set => {
    if (!set.drops[d]) return set;
    const reps = Math.max(1, Math.min(MAX_REPS, Math.round(drop.reps)));
    return { ...set, drops: set.drops.map((x, k) => (k === d ? { load: drop.load, reps } : x)) };
  });
}

export function removeDrop(s: Session, e: number, i: number, d: number): Session {
  return updateSet(s, e, i, set => (set.drops[d] ? { ...set, drops: set.drops.filter((_, k) => k !== d) } : set));
}

/** 记下这一组；已经做完的再点不变；没选重量时不能完成 */
export function completeSet(s: Session, e: number, i: number): Session {
  return updateSet(s, e, i, set => {
    if (set.done || !set.load) return set;
    if (set.load.kind === 'band' && set.load.bands.length === 0) return set;
    return { ...set, done: true };
  });
}

export function reopenSet(s: Session, e: number, i: number): Session {
  return updateSet(s, e, i, set => (set.done ? { ...set, done: false } : set));
}

/** 改第 i 组的重量。'rest'：后面没做的组跟着改；'one'：后面没做的组回到打开面板时的样子 */
export function applyLoad(s: Session, e: number, i: number, load: Load, scope: 'rest' | 'one', snapshot: (Load | null)[]): Session {
  return updateEntry(s, e, entry => {
    if (!entry.sets[i]) return entry;
    const sets = entry.sets.map((set, k) => {
      if (k === i) return { ...set, load, note: null };
      if (k < i || set.done) return set;
      if (scope === 'rest') return { ...set, load, note: null };
      const orig = k < snapshot.length ? snapshot[k] : set.load;
      return orig === set.load ? set : { ...set, load: orig };
    });
    return { ...entry, sets };
  });
}

/** 加一组：重量跟最后一组，次数 = 目标 */
export function addSet(s: Session, e: number): Session {
  return updateEntry(s, e, entry => {
    const last = entry.sets[entry.sets.length - 1];
    const set: SetRecord = { ...emptySet(last ? last.load : null, entry.reps), added: true };
    return { ...entry, status: entry.status === 'pending' ? 'active' : entry.status, sets: [...entry.sets, set] };
  });
}

/** 只删临时加的、还没做的组 */
export function removeSet(s: Session, e: number, i: number): Session {
  return updateEntry(s, e, entry => {
    const set = entry.sets[i];
    if (!set || !set.added || set.done) return entry;
    return { ...entry, sets: entry.sets.filter((_, k) => k !== i) };
  });
}

export function goToEntry(s: Session, e: number): Session {
  if (!s.entries[e] || s.currentEntry === e) return s;
  return { ...s, currentEntry: e };
}

const open = (x: ExerciseEntry) => x.status === 'pending' || x.status === 'active';

/** 练完一个动作：记下感觉和目标；移到它后面第一个还没做的动作，没有就从头找 */
export function finishEntry(s: Session, e: number, feel: Feel | null, goal: Goal): Session {
  const next = updateEntry(s, e, entry => ({ ...entry, status: 'finished', feel, goal }));
  const n = next.entries.length;
  let target = e;
  for (let step = 1; step < n; step++) {
    const k = (e + step) % n;
    if (open(next.entries[k])) { target = k; break; }
  }
  return { ...next, currentEntry: target };
}

/** 结束训练：一组都没做的动作记为跳过；做了的还没练完的记为练完（没有目标） */
export function endSession(s: Session): Session {
  return {
    ...s,
    status: 'ended',
    entries: s.entries.map(entry => {
      if (!entry.sets.some(x => x.done)) return { ...entry, status: 'skipped' };
      if (entry.status === 'finished') return entry;
      return { ...entry, status: 'finished', goal: null };
    }),
  };
}

export function sessionComplete(s: Session): boolean {
  return s.entries.every(x => x.status === 'finished' || x.status === 'skipped');
}

/** 这次训练里做完的组数（所有动作加起来；递减组不另算） */
export function doneSetCount(s: Session): number {
  return s.entries.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
}

/** 中途加重默认从第几组起：6→4，4→3，3→2 */
export function defaultStartSet(sets: number): number {
  return Math.floor(sets / 2) + 1;
}
