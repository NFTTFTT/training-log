import { fmt, r2 } from '../../domain/num';
import { segmentsText, setOutcome } from '../../domain/setRules';
import type { DropRecord, SetRecord } from '../../domain/types';
import { Icon } from '../kit/Icons';
import { MiniSquares } from '../kit/MiniSquares';
import css from './training.module.css';

export function Flags({ set }: { set: SetRecord }) {
  return (
    <>
      {set.flags.failure && <span className={css.flg}>力竭</span>}
      {set.flags.cheat && <span className={css.flg}>借力</span>}
      {set.flags.pain && <span className={`${css.flg} ${css.painFlg}`}>不适{set.flags.painPart ? '·' + set.flags.painPart : ''}</span>}
    </>
  );
}

export function DropsLine({ drops }: { drops: DropRecord[] }) {
  if (!drops.length) return null;
  return (
    <div className={css.dl}>
      {drops.map((d, k) => (
        <span key={k} className={css.dlItem}>
          <span>↓ <span className="num">{fmt(d.load.total)}</span></span>
          <MiniSquares reps={d.reps} rpAfter={[]} tone="drop" size="sm" />
          <span className="num">{d.reps}</span>
        </span>
      ))}
    </div>
  );
}

export function DiffBadge({ now, prev }: { now: number | null; prev: number | null }) {
  if (now === null || prev === null) return null;
  const d = r2(now - prev);
  if (!d) return null;
  return <span className={css.up}>{d > 0 ? '+' : '−'}{fmt(Math.abs(d))}</span>;
}

/** 账本里一组一行：组号 | 上次 | 这次 */
export function LedgerRow({ index, set, prev, prevTarget, target, follow, onReopen, onRemove }: {
  index: number; set: SetRecord; prev: SetRecord | null; prevTarget: number; target: number; follow: boolean;
  onReopen: () => void; onRemove: () => void;
}) {
  const prevDone = prev && prev.done && prev.load ? prev : null;
  const clickable = set.done;
  return (
    <div
      className={`${css.r1} ${set.done ? css.done : css.todo}`}
      data-testid={`ledger-row-${index}`}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? `重新编辑第 ${index + 1} 组` : undefined}
      onClick={clickable ? onReopen : undefined}
    >
      <span className={`num ${css.sn}`}>{index + 1}</span>
      <div className={`${css.cell} ${css.prev}`}>
        {prevDone && (
          <>
            <span className={`num ${css.wt} ${css.w1}`} data-testid="prev-weight">{fmt(prevDone.load!.total)}</span>
            <MiniSquares reps={prevDone.reps} rpAfter={prevDone.rpAfter} tone={setOutcome(prevDone, prevTarget)} />
            <span className={`num ${css.cnt}`}>{segmentsText(prevDone.reps, prevDone.rpAfter)}</span>
            <DropsLine drops={prevDone.drops} />
          </>
        )}
      </div>
      <div className={`${css.cell} ${css.now}`}>
        <span className={css.w2}>
          <span className={`num ${css.wt}`} data-testid="now-weight">{set.load ? fmt(set.load.total) : '—'}</span>
          <DiffBadge now={set.load ? set.load.total : null} prev={prevDone ? prevDone.load!.total : null} />
        </span>
        {set.done ? (
          <>
            <MiniSquares reps={set.reps} rpAfter={set.rpAfter} tone={setOutcome(set, target)} />
            <span className={`num ${css.cnt}`}>{segmentsText(set.reps, set.rpAfter)}</span>
            <Flags set={set} />
            <span className={css.ck} aria-label="做完了"><Icon name="check" size={16} /></span>
            <DropsLine drops={set.drops} />
          </>
        ) : (
          <>
            <MiniSquares reps={set.reps} rpAfter={[]} tone="plan" />
            <span className={`num ${css.cnt} ${css.dim}`}>{set.reps}</span>
            {follow && <span className={css.follow}>跟着改</span>}
            {set.note && <span className={css.noteTag}>{set.note}</span>}
            {set.added && (
              <button type="button" className={css.rowDel} aria-label="删掉这一组" onClick={e => { e.stopPropagation(); onRemove(); }}>
                <Icon name="trash" size={18} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
