import { sum } from './num';
import type { Band, BandRef } from './types';

const EPS = 1e-9;

export function bandTotal(bands: BandRef[]): number {
  return sum(bands.map(b => b.weight));
}

export function toRef(b: Band): BandRef {
  return { id: b.id, weight: b.weight, color: b.color };
}

/** 全部非空组合，每个组合按从重到轻排 */
function allCombos(bands: Band[]): Band[][] {
  const out: Band[][] = [];
  const n = Math.min(bands.length, 16);
  for (let mask = 1; mask < 1 << n; mask++) {
    const c: Band[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) c.push(bands[i]);
    out.push(c.sort((a, b) => b.weight - a.weight));
  }
  return out;
}

/** 平手：根数少的优先；再平手：含更重那根的优先（逐根比较） */
function preferred(a: Band[], b: Band[]): boolean {
  if (a.length !== b.length) return a.length < b.length;
  for (let i = 0; i < a.length; i++) if (a[i].weight !== b[i].weight) return a[i].weight > b[i].weight;
  return false;
}

function pick(bands: Band[], ok: (t: number) => boolean, closer: (t: number, best: number) => boolean): Band[] | null {
  let best: Band[] | null = null;
  let bestT = 0;
  for (const c of allCombos(bands)) {
    const t = sum(c.map(b => b.weight));
    if (!ok(t)) continue;
    if (!best || closer(t, bestT) || (Math.abs(t - bestT) < EPS && preferred(c, best))) { best = c; bestT = t; }
  }
  return best;
}

/** 总拉力 > total 中最小的 */
export function nextHeavierCombo(total: number, bands: Band[]): Band[] | null {
  return pick(bands, t => t > total + EPS, (t, b) => t < b - EPS);
}

/** 总拉力 < total 中最大的 */
export function nextLighterCombo(total: number, bands: Band[]): Band[] | null {
  return pick(bands, t => t < total - EPS, (t, b) => t > b + EPS);
}
