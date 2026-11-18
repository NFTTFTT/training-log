import { nextHeavierCombo, nextLighterCombo, toRef } from '../../domain/bands';
import { stepBarbell } from '../../domain/barbell';
import { dumbbellOptions } from '../../domain/dumbbell';
import { loadsEqual, makeBandLoad, makeBarbellLoad, makeDumbbellLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import type { DropRecord, Equipment, Load } from '../../domain/types';
import { Icon } from '../kit/Icons';
import css from './training.module.css';

const EPS = 1e-9;

/** 递减组的重量往轻（-1）或往重（+1）走一档；走不动时返回 null */
export function stepDropLoad(load: Load, dir: 1 | -1, eq: Equipment): Load | null {
  let next: Load | null = null;
  switch (load.kind) {
    case 'barbell':
      next = makeBarbellLoad(stepBarbell(load.perSide, dir, load.perSide, eq), eq);
      break;
    case 'dumbbell': {
      const opts = dumbbellOptions(eq.dumbbell.dials).filter(o => eq.dumbbell.allowMixed || o.standard);
      const pick = dir === 1 ? opts.find(o => o.weight > load.total + EPS) : [...opts].reverse().find(o => o.weight < load.total - EPS);
      next = pick ? makeDumbbellLoad(pick.left, pick.right) : null;
      break;
    }
    case 'band': {
      const combo = dir === 1 ? nextHeavierCombo(load.total, eq.bands) : nextLighterCombo(load.total, eq.bands);
      next = combo ? makeBandLoad(combo.map(toRef)) : null;
      break;
    }
  }
  return next && !loadsEqual(next, load) ? next : null;
}

/** 递减组一行：重量 −/+、次数小格子、删掉 */
export function DropRow({ drop, index, eq, onChange, onRemove }: {
  drop: DropRecord; index: number; eq: Equipment; onChange: (d: DropRecord) => void; onRemove: () => void;
}) {
  const lighter = stepDropLoad(drop.load, -1, eq);
  const heavier = stepDropLoad(drop.load, 1, eq);
  const count = Math.min(30, drop.reps >= 12 ? drop.reps + 4 : 12);
  const cells = [];
  for (let q = 1; q <= count; q++) {
    cells.push(
      <button key={q} type="button" aria-label={`递减 ${q} 次`} className={q <= drop.reps ? css.sel : css.rest}
        onClick={() => onChange({ load: drop.load, reps: q })}>{q}</button>,
    );
  }
  return (
    <div className={css.drow} data-testid={`drop-${index}`}>
      <span className={css.dlab}><Icon name="drop" size={16} />递减 {index + 1}</span>
      <span className={css.mstep}>
        <button type="button" aria-label="轻一点" disabled={!lighter} onClick={() => lighter && onChange({ load: lighter, reps: drop.reps })}><Icon name="minus" size={16} /></button>
        <span className="num">{fmt(drop.load.total)}</span>
        <button type="button" aria-label="重一点" disabled={!heavier} onClick={() => heavier && onChange({ load: heavier, reps: drop.reps })}><Icon name="plus" size={16} /></button>
      </span>
      <span className={css.unit}>磅</span>
      <span className={css.dsq}>{cells}</span>
      <span className={`num ${css.dn}`}>{drop.reps}</span>
      <button type="button" className={css.drm} aria-label="删掉这个递减组" onClick={onRemove}><Icon name="close" size={18} /></button>
    </div>
  );
}
