import { r2, sum } from './num';
import type { Equipment } from './types';

const EPS = 1e-9;

export function barbellTotal(perSide: number[], barWeight: number): number {
  return r2(barWeight + 2 * sum(perSide));
}

/** 从重到轻 */
export function sortSide(perSide: number[]): number[] {
  return [...perSide].sort((a, b) => b - a);
}

function plateThickness(weight: number, eq: Equipment): number {
  const p = eq.plates.find(x => Math.abs(x.weight - weight) < EPS);
  return p ? p.thickness : 1;
}

/** 每侧所有片的厚度之和；清单里没有的片按厚度 1 算 */
export function sideThickness(perSide: number[], eq: Equipment): number {
  return r2(perSide.reduce((t, w) => t + plateThickness(w, eq), 0));
}

/** 每种重量的片：每侧最多几片、厚度（同重量的几种合在一起算） */
function plateKinds(eq: Equipment): { weight: number; perSideMax: number; thickness: number }[] {
  const byWeight = new Map<number, { weight: number; count: number; thickness: number }>();
  for (const p of eq.plates) {
    const k = byWeight.get(p.weight);
    if (k) { k.count += p.count; k.thickness = Math.max(k.thickness, p.thickness); }
    else byWeight.set(p.weight, { weight: p.weight, count: p.count, thickness: p.thickness });
  }
  return [...byWeight.values()]
    .map(k => ({ weight: k.weight, perSideMax: Math.floor(k.count / 2), thickness: k.thickness }))
    .filter(k => k.weight > 0 && k.perSideMax > 0)
    .sort((a, b) => b.weight - a.weight);
}

export function roomFor(perSide: number[], weight: number, eq: Equipment): { n: number; why: 'ok' | 'used-up' | 'too-thick' } {
  const kind = plateKinds(eq).find(k => Math.abs(k.weight - weight) < EPS);
  if (!kind) return { n: 0, why: 'used-up' };
  const used = perSide.filter(w => Math.abs(w - weight) < EPS).length;
  const stock = Math.max(0, kind.perSideMax - used);
  if (stock === 0) return { n: 0, why: 'used-up' };
  const free = eq.bar.maxThickness - sideThickness(perSide, eq);
  const byThickness = Math.max(0, Math.floor(free / kind.thickness + EPS));
  const n = Math.min(stock, byThickness);
  return n > 0 ? { n, why: 'ok' } : { n: 0, why: 'too-thick' };
}

const comboCache = new WeakMap<Equipment, number[][]>();

/** 所有能挂出来的每侧组合（从重到轻排） */
function allCombos(eq: Equipment): number[][] {
  const hit = comboCache.get(eq);
  if (hit) return hit;
  const kinds = plateKinds(eq);
  const out: number[][] = [];
  const cur: number[] = [];
  const walk = (i: number, thick: number) => {
    if (i === kinds.length) { out.push([...cur]); return; }
    const k = kinds[i];
    walk(i + 1, thick);
    let added = 0;
    for (let n = 1; n <= k.perSideMax; n++) {
      if (thick + n * k.thickness > eq.bar.maxThickness + EPS) break;
      cur.push(k.weight); added++;
      walk(i + 1, thick + n * k.thickness);
    }
    cur.length -= added;
  };
  walk(0, 0);
  comboCache.set(eq, out);
  return out;
}

/** 升序、去重 */
export function reachableTotals(eq: Equipment): number[] {
  const set = new Set(allCombos(eq).map(c => barbellTotal(c, eq.bar.weight)));
  return [...set].sort((a, b) => a - b);
}

/** 距离 = 每种重量的片数差之和（两边出现过的重量都算） */
function distance(a: number[], b: number[]): number {
  const ws = new Set([...a, ...b]);
  let d = 0;
  for (const w of ws) d += Math.abs(a.filter(x => x === w).length - b.filter(x => x === w).length);
  return d;
}

/** 平手规则：片数少的优先；还平手：逐片比较，重的在前的优先 */
function better(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return a.length < b.length;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

/** 在总重相等的组合里挑和 ref 相比换片最少的 */
export function solveBarbell(total: number, ref: number[], eq: Equipment): number[] | null {
  let best: number[] | null = null;
  let bestD = Infinity;
  for (const c of allCombos(eq)) {
    if (Math.abs(barbellTotal(c, eq.bar.weight) - total) > EPS) continue;
    const d = distance(c, ref);
    if (d < bestD || (d === bestD && best && better(c, best))) { best = c; bestD = d; }
  }
  return best ? [...best] : null;
}

/** 走到下一个（或上一个）能挂出来的总重；到头了原样返回 */
export function stepBarbell(current: number[], dir: 1 | -1, ref: number[], eq: Equipment): number[] {
  const now = barbellTotal(current, eq.bar.weight);
  const totals = reachableTotals(eq);
  const next = dir === 1
    ? totals.find(t => t > now + EPS)
    : [...totals].reverse().find(t => t < now - EPS);
  if (next === undefined) return current;
  return solveBarbell(next, ref, eq) ?? current;
}

export function nearestNotAbove(total: number, eq: Equipment): number | null {
  const below = reachableTotals(eq).filter(t => t <= total + EPS);
  return below.length ? below[below.length - 1] : null;
}

export function addPlate(perSide: number[], weight: number): number[] {
  return sortSide([...perSide, weight]);
}

export function removeOne(perSide: number[], weight: number): number[] {
  const i = perSide.findIndex(w => Math.abs(w - weight) < EPS);
  return i < 0 ? [...perSide] : removeAt(perSide, i);
}

export function removeAt(perSide: number[], index: number): number[] {
  return perSide.filter((_, i) => i !== index);
}
