import type { Session } from '../../domain/types';
import { EquipIcon } from '../kit/Icons';
import css from './training.module.css';

/** 本计划全部动作的列表，每个动作后面一排小条表示做了几组 */
export function ExerciseMenu({ session, index, onPick, onEnd, onClose }: {
  session: Session; index: number; onPick: (e: number) => void; onEnd: (() => void) | null; onClose: () => void;
}) {
  return (
    <>
      <div className={css.menuScrim} onClick={onClose} />
      <div className={css.menu} role="menu">
        {session.entries.map((e, i) => {
          const total = e.sets.length || e.plannedSets;
          const done = e.sets.filter(x => x.done).length;
          return (
            <button key={i} type="button" role="menuitem" className={`${css.it} ${i === index ? css.c : ''} ${e.status === 'finished' || e.status === 'skipped' ? css.d : ''}`}
              onClick={() => onPick(i)}>
              <EquipIcon kind={e.equipment} />
              <span className={`num ${css.k}`}>{i + 1}</span>
              <span className={css.itName}>{e.name}</span>
              {e.status === 'skipped' && <small className={css.skipTag}>跳过</small>}
              <span className={css.pp} aria-label={`做了 ${done} 组`}>
                {Array.from({ length: total }, (_, k) => <i key={k} className={k < done ? css.on : ''} />)}
              </span>
            </button>
          );
        })}
        {onEnd && (
          <button type="button" className={`${css.it} ${css.endIt}`} onClick={onEnd}>结束今天的训练</button>
        )}
      </div>
    </>
  );
}
