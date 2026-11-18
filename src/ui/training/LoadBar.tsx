import { describeLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import type { Equipment, ExerciseEntry } from '../../domain/types';
import { BandDots } from '../kit/BandDots';
import { BarbellSvg } from '../kit/BarbellSvg';
import { DumbbellSvg } from '../kit/DumbbellSvg';
import { Icon } from '../kit/Icons';
import css from './load.module.css';

const KIND = { barbell: '杠铃', dumbbell: '哑铃', band: '弹力绳' } as const;

/** 改重量面板平时缩成最下面一条 */
export function LoadBar({ entry, setIndex, eq, onOpen }: { entry: ExerciseEntry; setIndex: number; eq: Equipment; onOpen: (() => void) | null }) {
  const set = entry.sets[setIndex];
  const load = set?.load ?? null;
  return (
    <div className={css.eqbar} data-testid="load-bar" onClick={onOpen ?? undefined} role={onOpen ? 'presentation' : undefined}>
      <span className={css.mbar}>
        {load?.kind === 'barbell' && <BarbellSvg perSide={load.perSide} eq={eq} width={170} height={40} />}
        {load?.kind === 'dumbbell' && <span className={css.mdb}><DumbbellSvg left={load.left} right={load.right} width={110} height={40} /></span>}
        {load?.kind === 'band' && <BandDots bands={load.bands} />}
      </span>
      {load ? (
        <>
          <span className={`num ${css.tot}`}>{fmt(load.total)}</span>
          <span className={css.ps}>磅{load.kind === 'dumbbell' ? '（每只）' : ''} · {describeLoad(load)}</span>
        </>
      ) : <span className={css.ps}>还没选重量</span>}
      <span className={css.sp} />
      {set && <span className={css.for}>{KIND[entry.equipment]} · 第 {setIndex + 1} 组</span>}
      {onOpen && (
        <button type="button" className={css.eqopen} onClick={e => { e.stopPropagation(); onOpen(); }}>
          <Icon name="up" size={18} />{entry.equipment === 'band' ? '换弹力绳' : '改重量'}
        </button>
      )}
    </div>
  );
}
