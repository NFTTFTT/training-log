import { fmt } from '../../domain/num';
import { inkOn, isLight } from './color';

/** 圆片：片的颜色，中间写重量 */
export function PlateDisc({ weight, color, size }: { weight: number; color: string; size: number }) {
  return (
    <span
      className="num"
      style={{
        width: size, height: size, borderRadius: '50%', background: color, color: inkOn(color),
        display: 'inline-grid', placeItems: 'center', flex: 'none', fontWeight: 600,
        fontSize: Math.round(size * 0.36),
        boxShadow: `inset 0 0 0 ${Math.max(2, Math.round(size / 13))}px ${isLight(color) ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.16)'}`,
      }}
    >
      {fmt(weight)}
    </span>
  );
}
