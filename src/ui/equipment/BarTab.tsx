import { reachableTotals } from '../../domain/barbell';
import { fmt, r2 } from '../../domain/num';
import type { Equipment } from '../../domain/types';
import { Stepper } from '../kit/Stepper';
import css from './equipment.module.css';

/** 杠铃：杆重、每侧最多挂多厚 */
export function BarTab({ eq, onSave }: { eq: Equipment; onSave: (eq: Equipment) => void }) {
  const bar = eq.bar;
  const setBar = (patch: Partial<Equipment['bar']>) => onSave({ ...eq, bar: { ...bar, ...patch } });
  const totals = reachableTotals(eq);
  return (
    <div className={`${css.sbody} ${css.one}`}>
      <div className={css.slist}>
        <div className={`${css.sblock} ${css.row}`}>
          <div><b>杆重</b><small>记录里的总重包含杆重</small></div>
          <span data-testid="bar-stepper">
            <Stepper value={fmt(bar.weight)} unit="磅" onMinus={() => setBar({ weight: r2(bar.weight - 0.5) })} onPlus={() => setBar({ weight: r2(bar.weight + 0.5) })} minusDisabled={bar.weight <= 5} />
          </span>
        </div>
        <div className={`${css.sblock} ${css.row}`}>
          <div><b>每侧最多挂多厚</b><small>按“现在的小片”算几片厚；25 磅这种厚片在重量片里设厚度</small></div>
          <span data-testid="thickness-stepper">
            <Stepper value={String(bar.maxThickness)} unit="片厚" onMinus={() => setBar({ maxThickness: bar.maxThickness - 1 })} onPlus={() => setBar({ maxThickness: bar.maxThickness + 1 })}
              minusDisabled={bar.maxThickness <= 2} plusDisabled={bar.maxThickness >= 14} />
          </span>
        </div>
        <p className={css.snote}>按现在的片和设置，杠铃能挂出 <b>{fmt(totals[0] ?? bar.weight)}</b> 到 <b>{fmt(totals[totals.length - 1] ?? bar.weight)}</b> 磅，每次差 1 磅。</p>
      </div>
    </div>
  );
}
