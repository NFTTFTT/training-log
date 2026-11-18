import { bandTotal, toRef } from './bands';
import { barbellTotal, nearestNotAbove, sideThickness, solveBarbell, sortSide } from './barbell';
import { dumbbellOptions, dumbbellWeight } from './dumbbell';
import { fmt } from './num';
import type { BandRef, Equipment, Load } from './types';

const EPS = 1e-9;

export function makeBarbellLoad(perSide: number[], eq: Equipment): Load {
  const side = sortSide(perSide);
  return { kind: 'barbell', perSide: side, barWeight: eq.bar.weight, total: barbellTotal(side, eq.bar.weight) };
}

export function makeDumbbellLoad(left: number, right: number): Load {
  return { kind: 'dumbbell', left, right, total: dumbbellWeight(left, right) };
}

export function makeBandLoad(bands: BandRef[]): Load {
  const sorted = [...bands].sort((a, b) => b.weight - a.weight);
  return { kind: 'band', bands: sorted, total: bandTotal(sorted) };
}

export function loadTotal(load: Load): number {
  return load.total;
}

export function loadsEqual(a: Load | null, b: Load | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === 'barbell' && b.kind === 'barbell') {
    return a.barWeight === b.barWeight && a.perSide.length === b.perSide.length && a.perSide.every((w, i) => w === b.perSide[i]);
  }
  if (a.kind === 'dumbbell' && b.kind === 'dumbbell') return a.left === b.left && a.right === b.right;
  if (a.kind === 'band' && b.kind === 'band') {
    const ids = (l: BandRef[]) => l.map(x => x.id).sort().join('|');
    return ids(a.bands) === ids(b.bands);
  }
  return false;
}

/** '每侧 5 + 5 + 4.5 + 2.5' / '空杆' / '拨盘 35 | 40' / '30 + 20' */
export function describeLoad(load: Load): string {
  switch (load.kind) {
    case 'barbell':
      return load.perSide.length ? '每侧 ' + load.perSide.map(fmt).join(' + ') : '空杆';
    case 'dumbbell':
      return `拨盘 ${fmt(load.left)} | ${fmt(load.right)}`;
    case 'band':
      return load.bands.length ? load.bands.map(b => fmt(b.weight)).join(' + ') : '没选弹力绳';
  }
}

const cannotNote = (from: number, to: number) => `上次的 ${fmt(from)} 现在配不出来，先填了 ${fmt(to)}`;

function barbellFits(perSide: number[], eq: Equipment): boolean {
  for (const w of new Set(perSide)) {
    const count = eq.plates.filter(p => Math.abs(p.weight - w) < EPS).reduce((n, p) => n + p.count, 0);
    if (count === 0) return false;
    if (perSide.filter(x => x === w).length > Math.floor(count / 2)) return false;
  }
  return sideThickness(perSide, eq) <= eq.bar.maxThickness + EPS;
}

/** 器械变了以后，把上次（或目标）的负荷换成现在配得出来的（设计文档 8.5） */
export function fitLoad(load: Load, eq: Equipment): { load: Load; note: string | null } {
  switch (load.kind) {
    case 'barbell': {
      if (barbellFits(load.perSide, eq)) return { load: makeBarbellLoad(load.perSide, eq), note: null };
      const same = solveBarbell(load.total, load.perSide, eq);
      if (same) return { load: makeBarbellLoad(same, eq), note: null };
      const near = nearestNotAbove(load.total, eq);
      const side = near === null ? [] : solveBarbell(near, load.perSide, eq) ?? [];
      const fitted = makeBarbellLoad(side, eq);
      return { load: fitted, note: cannotNote(load.total, fitted.total) };
    }
    case 'dumbbell': {
      const { dials, allowMixed } = eq.dumbbell;
      const has = (d: number) => dials.some(x => Math.abs(x - d) < EPS);
      if (has(load.left) && has(load.right) && (allowMixed || load.left === load.right)) return { load, note: null };
      const options = dumbbellOptions(dials).filter(o => allowMixed || o.standard);
      if (!options.length) return { load, note: null };
      const same = options.find(o => Math.abs(o.weight - load.total) < EPS);
      if (same) return { load: makeDumbbellLoad(same.left, same.right), note: null };
      const below = options.filter(o => o.weight < load.total);
      const pick = below.length ? below[below.length - 1] : options[0];
      return { load: makeDumbbellLoad(pick.left, pick.right), note: cannotNote(load.total, pick.weight) };
    }
    case 'band': {
      const kept: BandRef[] = [];
      const gone: number[] = [];
      for (const b of load.bands) {
        const now = eq.bands.find(x => x.id === b.id);
        if (now) kept.push(toRef(now)); else gone.push(b.weight);
      }
      const note = gone.length ? `上次用的 ${gone.map(fmt).join('、')} 磅弹力绳已经删了` : null;
      return { load: makeBandLoad(kept), note };
    }
  }
}
