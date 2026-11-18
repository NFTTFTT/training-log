import type { ExerciseEntry, Session } from '../../domain/types';
import { monthDay } from '../../domain/dates';
import { Icon } from '../kit/Icons';
import css from './training.module.css';

export function entryMeta(e: Pick<ExerciseEntry, 'plannedSets' | 'reps' | 'atLeast' | 'rest' | 'note'>): string {
  return [`${e.plannedSets} 组 × ${e.reps}${e.atLeast ? '+' : ''} 次`, e.rest, e.note].filter(Boolean).join(' · ');
}

/** 顶栏：‹ 主菜单 | 动作序号和名字（点开动作列表） | 上一个 / 下一个 */
export function TrainingHeader({ session, index, menuOpen, onBack, onMenu, onPrev, onNext }: {
  session: Session; index: number; menuOpen: boolean;
  onBack: () => void; onMenu: () => void; onPrev: () => void; onNext: () => void;
}) {
  const entry = session.entries[index];
  return (
    <header className={css.hd}>
      <button type="button" className={css.back} onClick={onBack}><span aria-hidden="true">‹</span> 主菜单</button>
      <button type="button" className={`${css.exbtn} ${menuOpen ? css.on : ''}`} aria-haspopup="menu" aria-expanded={menuOpen} onClick={onMenu}>
        <span role="heading" aria-level={1} className={css.exname}>
          <span className={`num ${css.exno}`}>{index + 1}</span>{entry.name}
        </span>
        <Icon name="down" size={20} />
      </button>
      <span className={css.meta}>
        {session.status === 'ended' && <b className={css.pastTag}>{monthDay(session.date)} 的记录</b>}
        {entryMeta(entry)}
      </span>
      <span className={css.sp} />
      <button type="button" className={css.navbtn} aria-label="上一个动作" disabled={index === 0} onClick={onPrev}><Icon name="left" /></button>
      <span className={css.expips} aria-hidden="true">
        {session.entries.map((e, i) => (
          <i key={i} className={i === index ? css.c : e.status === 'finished' ? css.d : e.status === 'skipped' ? css.s : ''} />
        ))}
      </span>
      <button type="button" className={css.navbtn} aria-label="下一个动作" disabled={index === session.entries.length - 1} onClick={onNext}><Icon name="right" /></button>
    </header>
  );
}
