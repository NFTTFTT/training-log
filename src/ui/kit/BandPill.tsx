import type { CSSProperties } from 'react';
import { fmt } from '../../domain/num';
import type { Band } from '../../domain/types';
import { inkOn, tint } from './color';
import s from './kit.module.css';

/** 弹力绳大按钮：点选、再点取消 */
export function BandPill({ band, selected, onToggle, small }: { band: Band; selected: boolean; onToggle: () => void; small?: boolean }) {
  const style = { '--c': band.color, '--t': tint(band.color), '--k': inkOn(band.color) } as CSSProperties;
  return (
    <button
      type="button"
      className={`${s.bandPill} ${small ? s.bandPillSm : ''} ${selected ? s.on : ''}`}
      style={style}
      aria-pressed={selected}
      aria-label={`${fmt(band.weight)} 磅${band.colorName}`}
      onClick={onToggle}
    >
      <span className="num">{fmt(band.weight)}</span>
      {!small && <small>{band.colorName}</small>}
    </button>
  );
}
