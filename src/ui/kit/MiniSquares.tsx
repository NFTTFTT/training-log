import type { Outcome } from '../../domain/types';
import s from './kit.module.css';

export type Tone = Outcome | 'plan' | 'drop';

/** 一次一个小方块，每 5 格多一点空隙，RP 画一根竖线 */
export function MiniSquares({ reps, rpAfter, tone, size = 'md' }: { reps: number; rpAfter: number[]; tone: Tone; size?: 'md' | 'sm' | 'xs' }) {
  const items = [];
  for (let i = 1; i <= reps; i++) {
    items.push(<i key={'q' + i} data-rep={i} className={`${s.mq} ${s['t-' + tone]} ${i % 5 === 0 && i < reps ? s.mqGap : ''}`} />);
    if (i < reps && rpAfter.includes(i)) items.push(<b key={'r' + i} data-rp={i} className={s.mqRp} />);
  }
  return (
    <span className={`${s.mini} ${s['mini-' + size]}`} role="img" aria-label={`${reps} 次`}>
      {items}
    </span>
  );
}
