import type { Outcome } from '../../domain/types';
import css from './training.module.css';

export interface SquareLayout { count: number; size: number; gap: number; groupGap: number }

const MIN = 22, MAX = 34, HEIGHT = 46, MAX_SQUARES = 30;

function fit(count: number, width: number, gap: number, groupGap: number): number {
  const gaps = (count - 1) * gap + Math.floor((count - 1) / 5) * groupGap;
  return Math.floor((width - gaps) / count);
}

/** 格数 = max(目标 + 5, min(当前次数 + 3, 30))；格宽在 22～34 之间，挤不下时缩小间隙 */
export function squareLayout(reps: number, target: number, width: number): SquareLayout {
  const count = Math.min(Math.max(target + 5, Math.min(reps + 3, MAX_SQUARES)), Math.max(MAX_SQUARES, target));
  let gap = 6, groupGap = 10;
  let size = fit(count, width, gap, groupGap);
  if (size < MIN) { gap = 3; groupGap = 6; size = fit(count, width, gap, groupGap); }
  return { count, size: Math.max(MIN, Math.min(MAX, size)), gap, groupGap };
}

const xAt = (i: number, l: SquareLayout) => (i - 1) * (l.size + l.gap) + Math.floor((i - 1) / 5) * l.groupGap;
const gapX = (k: number, l: SquareLayout) => (xAt(k, l) + l.size + xAt(k + 1, l)) / 2;

const TONE: Record<Outcome, string> = { ok: 'var(--ok)', rp: 'var(--rp)', miss: 'var(--miss)' };

export const SQ_TOP = 16;
export const SQ_HEIGHT = HEIGHT;

/** 正在做的那组的次数大格子：点格子 = 做到第几次；点格子下面的小圆点 = 在那里 RP */
export function RepSquares({ reps, target, rpAfter, last, width, onReps, onToggleRp }: {
  reps: number; target: number; rpAfter: number[];
  last: { reps: number; rpAfter: number[]; tone: Outcome } | null;
  width: number; onReps: (n: number) => void; onToggleRp: (after: number) => void;
}) {
  const l = squareLayout(reps, target, width);
  const W = xAt(l.count, l) + l.size;
  const railTop = SQ_TOP + HEIGHT + 4;
  const H = railTop + 36;
  const squares = [];
  for (let i = 1; i <= l.count; i++) {
    const kind = i <= reps ? css.sel : i <= target ? css.rest : css.ext;
    squares.push(
      <button key={i} type="button" data-testid={`sq-${i}`} className={`${css.bq} ${kind}`}
        style={{ left: xAt(i, l), top: SQ_TOP, width: `${l.size}px`, height: HEIGHT }} onClick={() => onReps(i)}>
        {i}
      </button>,
    );
  }
  const lastBits = [];
  if (last) {
    for (let i = 1; i <= Math.min(last.reps, l.count); i++) {
      lastBits.push(<i key={'l' + i} data-testid={`last-${i}`} className={css.st} style={{ left: xAt(i, l), top: 0, width: l.size, background: TONE[last.tone] }} />);
    }
    for (const q of last.rpAfter) {
      if (q < last.reps && q < l.count) lastBits.push(<b key={'lr' + q} data-testid="last-rp" className={css.rpb} style={{ left: gapX(q, l) - 1.5, top: -3, width: 3, height: 14 }} />);
    }
  }
  const rpBars = rpAfter.filter(q => q < reps).map(q => (
    <b key={'r' + q} className={css.rpb} style={{ left: gapX(q, l) - 2, top: SQ_TOP - 5, width: 4, height: HEIGHT + 10 }} />
  ));
  const gaps = [];
  for (let k = 1; k < reps && k < l.count; k++) {
    const on = rpAfter.includes(k);
    const x0 = xAt(k, l) + l.size / 2;
    const w = xAt(k + 1, l) - xAt(k, l);
    gaps.push(
      <button key={'g' + k} type="button" data-testid={`gap-${k}`} aria-pressed={on} aria-label={`在第 ${k} 次后面 RP`}
        className={`${css.gp} ${on ? css.on : ''}`} style={{ left: x0, top: railTop, width: w }} onClick={() => onToggleRp(k)}>
        <i style={{ left: gapX(k, l) - x0 }}>{on ? 'RP' : ''}</i>
      </button>,
    );
  }
  return (
    <div className={css.big} style={{ width: W, height: H }}>
      {lastBits}
      {squares}
      {rpBars}
      {gaps}
    </div>
  );
}
