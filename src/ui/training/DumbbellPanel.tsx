import { useState } from 'react';
import { dumbbellOptions, endDifference } from '../../domain/dumbbell';
import { makeDumbbellLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import type { Equipment, Load } from '../../domain/types';
import { DumbbellSvg } from '../kit/DumbbellSvg';
import { Seg } from '../kit/Seg';
import css from './load.module.css';

const EPS = 1e-9;
const same = (a: number, b: number) => Math.abs(a - b) < EPS;

/** 哑铃：默认“拨两侧”（左右各一排拨盘数），第二页“按重量选” */
export function DumbbellPanel({ load, last, eq, onLoad }: { load: Load | null; last: Load | null; eq: Equipment; onLoad: (load: Load) => void }) {
  const [page, setPage] = useState<'dial' | 'weight'>('dial');
  const dials = [...new Set(eq.dumbbell.dials)].sort((a, b) => a - b);
  const min = dials[0] ?? 5;
  const left = load && load.kind === 'dumbbell' ? load.left : min;
  const right = load && load.kind === 'dumbbell' ? load.right : min;
  const lastDb = last && last.kind === 'dumbbell' ? last : null;
  const w = (left + right) / 2;
  const diff = endDifference(left, right);
  const readout = `${fmt(w)} 磅（每只），左边拨 ${fmt(left)}，右边拨 ${fmt(right)}，${diff ? `两头差 ${fmt(diff)} 磅` : '两头一样重'}`;
  const pick = (side: 'left' | 'right', d: number) => {
    if (!eq.dumbbell.allowMixed) onLoad(makeDumbbellLoad(d, d));
    else onLoad(side === 'left' ? makeDumbbellLoad(d, right) : makeDumbbellLoad(left, d));
  };
  const options = dumbbellOptions(dials).filter(o => eq.dumbbell.allowMixed || o.standard);
  return (
    <div className={css.dbBody}>
      <div className={css.dbtop}>
        <span className={css.dbpic}><DumbbellSvg left={left} right={right} width={190} height={64} labels /></span>
        <span className={css.dbro}>{readout}</span>
        <span className={css.sp} />
        <Seg options={[{ value: 'dial', label: '拨两侧' }, { value: 'weight', label: '按重量选' }]} value={page} onChange={setPage} />
      </div>
      {page === 'dial' ? (
        <div className={css.dials2}>
          {(['left', 'right'] as const).map(side => {
            const cur = side === 'left' ? left : right;
            const lastV = lastDb ? (side === 'left' ? lastDb.left : lastDb.right) : null;
            return (
              <div key={side} className={css.drow2} data-testid={`dial-${side}`}>
                <span>{side === 'left' ? '左边' : '右边'}</span>
                {dials.map(d => (
                  <button key={d} type="button" className={`num ${css.dc} ${same(d, cur) ? css.on : ''} ${lastV !== null && same(d, lastV) ? css.last : ''}`}
                    aria-pressed={same(d, cur)} data-last={lastV !== null && same(d, lastV) ? 'true' : undefined} onClick={() => pick(side, d)}>
                    {fmt(d)}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className={css.dbw}>
            {options.map(o => {
              const on = same(o.weight, w);
              const isLast = !!lastDb && same(o.weight, lastDb.total);
              return (
                <button key={o.weight} type="button" aria-label={`${fmt(o.weight)} 磅`} aria-pressed={on}
                  className={`${css.dt} ${o.standard ? css.std : ''} ${o.far ? css.far : ''} ${on ? css.on : ''} ${isLast ? css.last : ''}`}
                  data-option={o.weight} data-far={o.far ? 'true' : undefined} data-last={isLast ? 'true' : undefined}
                  onClick={() => onLoad(makeDumbbellLoad(o.left, o.right))}>
                  <b>{fmt(o.weight)}</b>
                  {!o.standard && <small>{fmt(o.left)}|{fmt(o.right)}</small>}
                </button>
              );
            })}
          </div>
          <div className={css.dbleg}>粗字 = 两侧拨一样；小字 = 两侧拨盘数；虚线框 = 两头差得多；灰底线 = 上次用的</div>
        </>
      )}
    </div>
  );
}
