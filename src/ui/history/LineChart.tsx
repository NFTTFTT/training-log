import { daysBetween, monthDay } from '../../domain/dates';
import { variantFrom, type HistoryPoint } from '../../domain/history';
import { fmt } from '../../domain/num';
import type { Outcome } from '../../domain/types';

const STEPS = [1, 2, 2.5, 5, 10, 20];
const COLOR: Record<Outcome, string> = { ok: '#2E9A5E', rp: '#E2A11B', miss: '#D5533D' };
/** 换练法之前的旧点和旧线 */
const OLD = '#B4BBC0';

/** 纵轴刻度步长：从 [1, 2, 2.5, 5, 10, 20] 里取第一个让刻度不超过 6 段的 */
export function tickStep(min: number, max: number): number {
  const segs = (s: number) => Math.ceil(max / s - 1e-9) - Math.floor(min / s + 1e-9);
  for (const s of STEPS) if (segs(s) <= 6) return s;
  let s = 50;
  while (segs(s) > 6) s *= 2;
  return s;
}

function Marker({ outcome, x, y, muted }: { outcome: Outcome; x: number; y: number; muted: boolean }) {
  const c = muted ? OLD : COLOR[outcome];
  if (outcome === 'ok') return <circle data-shape="circle" cx={x} cy={y} r={5.5} fill={c} stroke="#fff" strokeWidth={2} />;
  if (outcome === 'rp') {
    const r = 7;
    return <path data-shape="diamond" d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} fill={c} stroke="#fff" strokeWidth={2} strokeLinejoin="round" />;
  }
  return (
    <g data-shape="ring">
      <circle cx={x} cy={y} r={7} fill="#fff" />
      <circle cx={x} cy={y} r={5} fill="#fff" stroke={c} strokeWidth={3} />
    </g>
  );
}

/** 折线图：横轴日期，纵轴重量；每次训练一个点（那次最重的一组） */
export function LineChart({ points, selected, onSelect, width: W, height: H }: {
  points: HistoryPoint[]; selected: number; onSelect: (i: number) => void; width: number; height: number;
}) {
  const padL = 40, padR = 44, padT = 18, padB = 26;
  const iw = Math.max(10, W - padL - padR), ih = Math.max(10, H - padT - padB);
  if (!points.length) {
    return <svg width={W} height={H} role="img" aria-label="没有记录"><text x={W / 2} y={H / 2} textAnchor="middle" fill="#8C969D" fontSize={14}>这段时间没有记录</text></svg>;
  }
  const totals = points.map(p => p.total);
  const min = Math.min(...totals), max = Math.max(...totals);
  const step = tickStep(min, max);
  let lo = Math.floor(min / step + 1e-9) * step;
  let hi = Math.ceil(max / step - 1e-9) * step;
  if (hi - lo < 1e-9) { lo -= step; hi += step; }
  const first = points[0].date;
  const span = Math.max(1, daysBetween(first, points[points.length - 1].date));
  const x = (p: HistoryPoint) => (points.length === 1 ? padL + iw / 2 : padL + (daysBetween(first, p.date) / span) * iw);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * ih;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const last = points[points.length - 1];
  const sel = points[selected];
  // 每个“换练法”标记（第一个点上的不算）把线断开；最后一条分界线之前的都是旧练法
  const from = variantFrom(points);
  const breaks = points.map((_, i) => i).filter(i => i > 0 && points[i].variantStart);
  const segments = [0, ...breaks].map((start, k) => ({ start, end: k < breaks.length ? breaks[k] : points.length }));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="重量变化图" style={{ display: 'block' }}>
      {ticks.map(v => (
        <g key={v}>
          <line x1={padL} x2={W - padR + 10} y1={y(v)} y2={y(v)} stroke="#EDEFEC" strokeWidth={1} />
          <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize={13} fill="#8C969D" fontFamily="Barlow Condensed, sans-serif">{fmt(v)}</text>
        </g>
      ))}
      {points.map((p, i) => (i % labelEvery === 0 || i === points.length - 1) && (
        <text key={'d' + i} x={x(p)} y={H - 6} textAnchor="middle" fontSize={12} fill="#8C969D">{monthDay(p.date)}</text>
      ))}
      {sel && <line x1={x(sel)} x2={x(sel)} y1={padT - 6} y2={padT + ih} stroke="#5C3BDB" strokeWidth={1.5} strokeDasharray="4 4" />}
      {breaks.map(i => {
        const bx = (x(points[i - 1]) + x(points[i])) / 2;
        return (
          <g key={'b' + i} data-testid="variant-break">
            <line x1={bx} x2={bx} y1={padT - 6} y2={padT + ih} stroke="#A0A8AE" strokeWidth={1.5} strokeDasharray="4 4" />
            <text x={bx} y={padT - 8} textAnchor="middle" fontSize={11} fill="#8C969D">换练法</text>
          </g>
        );
      })}
      {segments.map(({ start, end }) => (
        <polyline key={'s' + start} data-segment={start} points={points.slice(start, end).map(p => `${x(p)},${y(p.total)}`).join(' ')}
          fill="none" stroke={end <= from ? OLD : '#4A5157'} strokeWidth={2} strokeLinejoin="round" />
      ))}
      {points.map((p, i) => (
        <g key={p.sessionId + i} data-point={i} data-selected={i === selected} data-muted={i < from} onClick={() => onSelect(i)} style={{ cursor: 'pointer' }}>
          {i === selected && <circle cx={x(p)} cy={y(p.total)} r={11} fill="none" stroke="#5C3BDB" strokeWidth={2} />}
          <Marker outcome={p.outcome} x={x(p)} y={y(p.total)} muted={i < from} />
          <circle cx={x(p)} cy={y(p.total)} r={17} fill="transparent" />
        </g>
      ))}
      <text data-testid="last-label" x={x(last) + 12} y={y(last.total) - 10} fontSize={17} fontWeight={700} fill="#23272B" fontFamily="Barlow Condensed, sans-serif">{fmt(last.total)}</text>
    </svg>
  );
}
