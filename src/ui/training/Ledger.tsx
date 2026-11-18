import type { ReactNode } from 'react';
import { monthDay } from '../../domain/dates';
import { goalText } from '../../domain/goals';
import { FEEL_LABELS } from '../../domain/seed';
import type { ExerciseEntry, Session } from '../../domain/types';
import { FaceIcon } from '../kit/FaceIcon';
import { Icon } from '../kit/Icons';
import { LedgerRow } from './LedgerRow';
import css from './training.module.css';

export function Legend() {
  return (
    <span className={css.legend}>
      <span><i style={{ background: 'var(--ok)' }} />顺利</span>
      <span><i style={{ background: 'var(--rp)' }} />接力</span>
      <span><i style={{ background: 'var(--miss)' }} />没做满</span>
    </span>
  );
}

/** 账本：每组一行，上次和这次左右并排 */
export function Ledger({ entry, reference, current, followFrom, renderCurrent, onReopen, onRemoveSet, onAddSet, onFinish, canFinish, canAddSet = true }: {
  entry: ExerciseEntry;
  reference: { session: Session; entry: ExerciseEntry } | null;
  current: number;
  followFrom: number | null;          // 改重量面板开着、选了“这组和后面”时，从这一组之后没做的组标“跟着改”
  renderCurrent: (i: number) => ReactNode;
  onReopen: (i: number) => void; onRemoveSet: (i: number) => void; onAddSet: () => void; onFinish: () => void;
  canFinish: boolean; canAddSet?: boolean;
}) {
  const ref = reference?.entry ?? null;
  return (
    <div className={css.lg}>
      <div className={`${css.r1} ${css.lh}`}>
        <span className={css.sn}>组</span>
        <div className={css.cell}>
          <b>上次</b>
          {reference ? (
            <>
              <span>{monthDay(reference.session.date)}</span>
              {ref!.feel !== null && <span className={css.feel}><FaceIcon feel={ref!.feel} size={16} />{FEEL_LABELS[ref!.feel]}</span>}
            </>
          ) : <span>还没练过</span>}
          <span className={css.sp} />
          <Legend />
        </div>
        <div className={css.cell}>
          <b>这次</b>
          {reference && (
            <span className={css.goal}><Icon name="flag" size={15} />目标 <b>{goalText(ref!.goal)}</b></span>
          )}
        </div>
      </div>
      {entry.sets.map((set, i) =>
        i === current ? <div key={i}>{renderCurrent(i)}</div> : (
          <LedgerRow
            key={i} index={i} set={set} prev={ref?.sets[i] ?? null} prevTarget={ref?.reps ?? entry.reps} target={entry.reps}
            follow={followFrom !== null && i > followFrom && !set.done}
            onReopen={() => onReopen(i)} onRemove={() => onRemoveSet(i)}
          />
        ))}
      {entry.sets.length === 0 && (
        <div className={css.emptyEntry}>{entry.status === 'skipped' ? '这次跳过了这个动作' : '正在准备这个动作…'}</div>
      )}
      <div className={css.lfoot}>
        {canAddSet && <button type="button" className={css.ghostbtn} onClick={onAddSet}>+ 加一组</button>}
        <span className={css.sp} />
        {canFinish && <button type="button" className={css.finbtn} onClick={onFinish}>练完这个动作</button>}
      </div>
    </div>
  );
}
