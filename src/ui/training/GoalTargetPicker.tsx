import { toRef } from '../../domain/bands';
import { stepBarbell } from '../../domain/barbell';
import { compareText } from '../../domain/goals';
import { describeLoad, makeBandLoad, makeBarbellLoad, makeDumbbellLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import { topSet } from '../../domain/setRules';
import type { Equipment, ExerciseEntry, Load } from '../../domain/types';
import { BandPill } from '../kit/BandPill';
import { Stepper } from '../kit/Stepper';
import css from './finish.module.css';

const EPS = 1e-9;

/** “加到多少”：杠铃 −/+ 调总重；哑铃左右两排拨盘；弹力绳直接点哪几根 */
export function GoalTargetPicker({ entry, target, eq, onTarget }: { entry: ExerciseEntry; target: Load; eq: Equipment; onTarget: (t: Load) => void }) {
  const cmp = compareText(target, entry);
  if (target.kind === 'barbell') {
    const top = topSet(entry);
    const ref = top?.load?.kind === 'barbell' ? top.load.perSide : target.perSide;
    const down = stepBarbell(target.perSide, -1, ref, eq);
    const up = stepBarbell(target.perSide, 1, ref, eq);
    return (
      <div className={css.gline}>
        <span data-testid="goal-stepper" className={css.fw}>
          <Stepper value={fmt(target.total)} unit="磅" onMinus={() => onTarget(makeBarbellLoad(down, eq))} onPlus={() => onTarget(makeBarbellLoad(up, eq))}
            minusDisabled={down === target.perSide} plusDisabled={up === target.perSide} />
        </span>
        <span data-testid="goal-total" hidden>{fmt(target.total)}</span>
        <span className={css.labSm}>
          <span>{describeLoad(target)} · {cmp}</span>
          <span>每点一次 ±1 磅（两侧各 ±0.5）</span>
        </span>
      </div>
    );
  }
  if (target.kind === 'dumbbell') {
    const dials = [...new Set(eq.dumbbell.dials)].sort((a, b) => a - b);
    const pick = (side: 'left' | 'right', d: number) => {
      if (!eq.dumbbell.allowMixed) onTarget(makeDumbbellLoad(d, d));
      else onTarget(side === 'left' ? makeDumbbellLoad(d, target.right) : makeDumbbellLoad(target.left, d));
    };
    return (
      <>
        <span className={css.gro}>
          <span><span className={`num ${css.big}`} data-testid="goal-total">{fmt(target.total)}</span> 磅（每只）</span>
          <small>左边拨 {fmt(target.left)}，右边拨 {fmt(target.right)} · {cmp}</small>
        </span>
        {(['left', 'right'] as const).map(side => {
          const cur = side === 'left' ? target.left : target.right;
          return (
            <div key={side} className={css.gdrow} data-testid={`goal-dial-${side}`}>
              <span>{side === 'left' ? '左边' : '右边'}</span>
              {dials.map(d => (
                <button key={d} type="button" className={`num ${css.dc} ${Math.abs(d - cur) < EPS ? css.on : ''}`} aria-pressed={Math.abs(d - cur) < EPS} onClick={() => pick(side, d)}>{fmt(d)}</button>
              ))}
            </div>
          );
        })}
      </>
    );
  }
  const ids = new Set(target.bands.map(b => b.id));
  const toggle = (id: string) => {
    const keep = target.bands.filter(b => b.id !== id && eq.bands.some(x => x.id === b.id));
    const band = eq.bands.find(b => b.id === id);
    onTarget(makeBandLoad(ids.has(id) || !band ? keep : [...keep, toRef(band)]));
  };
  return (
    <>
      <span className={css.gro}>
        <span><span className={`num ${css.big}`} data-testid="goal-total">{fmt(target.total)}</span> 磅</span>
        <small>{target.bands.length ? describeLoad(target) : '还没选'} · {cmp}</small>
      </span>
      <div className={css.gbts} style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(eq.bands.length, 1), 6)}, minmax(0, 1fr))` }}>
        {eq.bands.map(b => <BandPill key={b.id} band={b} selected={ids.has(b.id)} onToggle={() => toggle(b.id)} small />)}
      </div>
    </>
  );
}
