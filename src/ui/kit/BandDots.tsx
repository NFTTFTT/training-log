import type { BandRef } from '../../domain/types';
import s from './kit.module.css';

/** 弹力绳颜色小圆点，重的在前 */
export function BandDots({ bands }: { bands: BandRef[] }) {
  const sorted = [...bands].sort((a, b) => b.weight - a.weight);
  return (
    <span className={s.bds} aria-hidden="true">
      {sorted.map(b => <i key={b.id} data-band={b.id} style={{ background: b.color }} />)}
    </span>
  );
}
