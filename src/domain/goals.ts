import { nextHeavierCombo, nextLighterCombo, toRef } from './bands';
import { reachableTotals, solveBarbell } from './barbell';
import { nextStandardAbove } from './dumbbell';
import { makeBandLoad, makeBarbellLoad, makeDumbbellLoad } from './load';
import { fmt, r2 } from './num';
import { prefillSets } from './prefill';
import { topSet } from './setRules';
import type { Equipment, ExerciseEntry, Goal, Load } from './types';

const EPS = 1e-9;

const isAssist = (entry: ExerciseEntry) => entry.equipment === 'band' && entry.bandUse === 'assist';

/** 选“加重”时默认的目标负荷（设计文档 8.7） */
export function defaultGoalTarget(entry: ExerciseEntry, eq: Equipment): Load | null {
  const top = topSet(entry);
  if (!top || !top.load) return null;
  const load = top.load;
  switch (load.kind) {
    case 'barbell': {
      const t = reachableTotals(eq).find(x => x >= load.total + 2 - EPS);
      const side = t === undefined ? null : solveBarbell(t, load.perSide, eq);
      return side ? makeBarbellLoad(side, eq) : load;
    }
    case 'dumbbell': {
      const d = nextStandardAbove(load.total, eq.dumbbell.dials);
      return d === null ? load : makeDumbbellLoad(d, d);
    }
    case 'band': {
      const combo = isAssist(entry) ? nextLighterCombo(load.total, eq.bands) : nextHeavierCombo(load.total, eq.bands);
      return combo ? makeBandLoad(combo.map(toRef)) : load;
    }
  }
}

/** 目标和这次最重（辅助减重：最难）的一组比 */
export function compareText(target: Load, entry: ExerciseEntry): string {
  const top = topSet(entry);
  if (!top || !top.load) return '';
  const d = r2(target.total - top.load.total);
  if (isAssist(entry)) {
    if (d < 0) return `辅助少了 ${fmt(-d)} 磅（更难）`;
    if (d > 0) return `辅助多了 ${fmt(d)} 磅（更轻松）`;
    return '和这次最难的一组一样';
  }
  if (d > 0) return `比这次最重的一组 +${fmt(d)} 磅`;
  if (d < 0) return `比这次还轻 ${fmt(-d)} 磅`;
  return '和这次最重的一组一样';
}

/** 下次进来时每组会预填成什么（按计划的组数） */
export function previewNext(entry: ExerciseEntry, goal: Goal, eq: Equipment): (Load | null)[] {
  return prefillSets({ sets: entry.plannedSets, reps: entry.reps }, { ...entry, goal }, eq).map(s => s.load);
}

export function goalText(goal: Goal | null): string {
  if (!goal) return '保持不变';
  switch (goal.type) {
    case 'keep': return '保持不变';
    case 'smooth': return '力求顺利做满';
    case 'mid':
      return goal.target ? `中途加重 · 第 ${goal.startSet ?? 1} 组起 ${fmt(goal.target.total)}` : '中途加重';
    case 'all':
      return goal.target ? `全部加重 · ${fmt(goal.target.total)}` : '全部加重';
  }
}
