import type { Outcome } from '../../domain/types';

const COLOR: Record<Outcome, string> = { ok: '#2E9A5E', rp: '#E2A11B', miss: '#D5533D' };

/** 小折线：每次最重那组的变化，最后一个点按结果上色 */
export function Sparkline({ values, last }: { values: number[]; last: Outcome }) {
  const W = 56, H = 22, pad = 3;
  if (!values.length) return <svg width={W} height={H} aria-hidden="true" />;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => (values.length === 1 ? W / 2 : pad + (i / (values.length - 1)) * (W - 2 * pad));
  const y = (v: number) => (max === min ? H / 2 : pad + (1 - (v - min) / span) * (H - 2 * pad));
  const n = values.length - 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ flex: 'none' }}>
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="#A0A8AE" strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={x(n)} cy={y(values[n])} r={3} fill={COLOR[last]} />
    </svg>
  );
}
