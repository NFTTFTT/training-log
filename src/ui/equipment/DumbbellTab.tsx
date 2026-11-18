import { useState } from 'react';
import { dumbbellOptions } from '../../domain/dumbbell';
import { fmt, r2 } from '../../domain/num';
import type { Equipment } from '../../domain/types';
import { Icon } from '../kit/Icons';
import { Stepper } from '../kit/Stepper';
import { Toggle } from '../kit/Toggle';
import css from './equipment.module.css';

/** 哑铃：拨盘上的数字（可加、可删），以及“两侧可以拨不同的数” */
export function DumbbellTab({ eq, onSave }: { eq: Equipment; onSave: (eq: Equipment) => void }) {
  const dials = [...new Set(eq.dumbbell.dials)].sort((a, b) => a - b);
  const [adding, setAdding] = useState<number | null>(null);
  const value = adding ?? r2((dials[dials.length - 1] ?? 2.5) + 2.5);
  const setDb = (patch: Partial<Equipment['dumbbell']>) => onSave({ ...eq, dumbbell: { ...eq.dumbbell, ...patch } });
  const exists = dials.includes(value);
  const count = dumbbellOptions(dials).filter(o => eq.dumbbell.allowMixed || o.standard).length;
  return (
    <div className={`${css.sbody} ${css.one}`}>
      <div className={css.slist}>
        <div className={css.sblock}>
          <div className={css.sbH}>拨盘上的数字</div>
          <div className={css.dials}>
            {dials.map(d => (
              <span key={d} className={`num ${css.dial}`}>
                {fmt(d)}
                <button type="button" aria-label={`删掉 ${fmt(d)}`} disabled={dials.length <= 1} onClick={() => setDb({ dials: dials.filter(x => x !== d) })}>
                  <Icon name="close" size={14} />
                </button>
              </span>
            ))}
          </div>
          <div className={css.addDial} data-testid="dial-add">
            <span className={css.fl}>加一个数</span>
            <Stepper value={fmt(value)} onMinus={() => setAdding(r2(value - 2.5))} onPlus={() => setAdding(r2(value + 2.5))} minusDisabled={value <= 2.5} />
            <button type="button" className={css.save} disabled={exists} onClick={() => { setDb({ dials: [...dials, value].sort((a, b) => a - b) }); setAdding(null); }}>加上</button>
            {exists && <span className={css.fh}>已经有了</span>}
          </div>
        </div>
        <div className={css.sblock}>
          <Toggle on={eq.dumbbell.allowMixed} onChange={on => setDb({ allowMixed: on })} label="两侧可以拨不同的数" hint="一只哑铃的重量 = 两头拨盘数的平均" />
        </div>
        <p className={css.snote}>现在能调出 <b>{count}</b> 个重量。</p>
      </div>
    </div>
  );
}
