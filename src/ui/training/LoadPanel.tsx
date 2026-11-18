import { fmt, r2 } from '../../domain/num';
import type { BandRef, Equipment, ExerciseEntry, Load } from '../../domain/types';
import { Icon } from '../kit/Icons';
import { Seg } from '../kit/Seg';
import { BandPanel } from './BandPanel';
import { BarbellPanel } from './BarbellPanel';
import { DumbbellPanel } from './DumbbellPanel';
import css from './load.module.css';

export interface LoadPanelProps {
  entry: ExerciseEntry; setIndex: number; eq: Equipment; snapshot: (Load | null)[];
  lastLoad: Load | null;          // “上次”同一组的负荷（哑铃页的灰底线用）
  bandHistory: BandRef[][];       // 这个动作以前用过的弹力绳组合
  scope: 'rest' | 'one'; onScope: (s: 'rest' | 'one') => void;
  onLoad: (load: Load) => void; onClose: () => void;
}

/** 改重量面板：顶部写这组从多少改到多少、范围选择、“好”；下面按器械分 */
export function LoadPanel(p: LoadPanelProps) {
  const { entry, setIndex, eq, snapshot } = p;
  const set = entry.sets[setIndex];
  const from = snapshot[setIndex] ?? null;
  const now = set?.load ?? null;
  const d = from && now ? r2(now.total - from.total) : 0;
  const later = entry.sets.filter((x, k) => k > setIndex && !x.done).length;
  const refSide = from && from.kind === 'barbell' ? from.perSide : [];
  return (
    <section className={css.eqp} data-testid="load-panel" aria-label={`第 ${setIndex + 1} 组的重量`}>
      <div className={css.eqpH}>
        <span className={css.t}>第 {setIndex + 1} 组的重量</span>
        <span className={css.chg}>
          {from && d !== 0 && <><span className={`num ${css.n}`}>{fmt(from.total)}</span>→</>}
          <span className={`num ${css.n} ${css.to}`}>{now ? fmt(now.total) : '—'}</span>磅
          {d !== 0 && <span className={css.upb}>{d > 0 ? '+' : '−'}{fmt(Math.abs(d))}</span>}
        </span>
        <span className={css.sp} />
        {later > 0 && (
          <Seg options={[{ value: 'rest', label: `这组和后面 ${later} 组` }, { value: 'one', label: '只改这组' }]} value={p.scope} onChange={p.onScope} />
        )}
        <button type="button" className={css.okbtn} onClick={p.onClose}><Icon name="check" size={18} />好</button>
      </div>
      {entry.equipment === 'barbell' && <BarbellPanel load={now} refSide={refSide} eq={eq} onLoad={p.onLoad} />}
      {entry.equipment === 'dumbbell' && <DumbbellPanel load={now} last={p.lastLoad} eq={eq} onLoad={p.onLoad} />}
      {entry.equipment === 'band' && <BandPanel load={now} eq={eq} history={p.bandHistory} onLoad={p.onLoad} assist={entry.bandUse === 'assist'} />}
    </section>
  );
}
