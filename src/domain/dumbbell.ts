import { r2 } from './num';

const EPS = 1e-9;

export interface DumbbellOption { weight: number; left: number; right: number; standard: boolean; far: boolean }

/** 一只哑铃的重量 = 两头拨盘数的平均 */
export function dumbbellWeight(left: number, right: number): number {
  return r2((left + right) / 2);
}

/** 两头差 = 两个拨盘数之差的一半 */
export function endDifference(left: number, right: number): number {
  return r2(Math.abs(right - left) / 2);
}

function sortedDials(dials: number[]): number[] {
  return [...new Set(dials)].sort((a, b) => a - b);
}

/** 每个能调出的重量一项，取两头差最小的拨法，按重量升序 */
export function dumbbellOptions(dials: number[]): DumbbellOption[] {
  const ds = sortedDials(dials);
  const best = new Map<number, DumbbellOption>();
  for (let i = 0; i < ds.length; i++) {
    for (let j = i; j < ds.length; j++) {
      const left = ds[i], right = ds[j];
      const weight = dumbbellWeight(left, right);
      const prev = best.get(weight);
      if (prev && endDifference(prev.left, prev.right) <= endDifference(left, right)) continue;
      best.set(weight, { weight, left, right, standard: i === j, far: j - i > 1 });
    }
  }
  return [...best.values()].sort((a, b) => a.weight - b.weight);
}

export function nextStandardAbove(weight: number, dials: number[]): number | null {
  return sortedDials(dials).find(d => d > weight + EPS) ?? null;
}

/** 比它轻的最大拨盘数（递减组默认用） */
export function standardBelow(weight: number, dials: number[]): number | null {
  const below = sortedDials(dials).filter(d => d < weight - EPS);
  return below.length ? below[below.length - 1] : null;
}

export function nearestOptionNotAbove(weight: number, dials: number[]): DumbbellOption | null {
  const below = dumbbellOptions(dials).filter(o => o.weight <= weight + EPS);
  return below.length ? below[below.length - 1] : null;
}
