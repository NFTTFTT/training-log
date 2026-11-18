import type { Equipment } from '../../domain/types';
import { GONE_PLATE, isLight } from './color';

interface PlateProps { x: number; cy: number; w: number; h: number; color: string; index: number; onRemove?: (index: number) => void }

function Plate({ x, cy, w, h, color, index, onRemove }: PlateProps) {
  const light = isLight(color);
  return (
    <g data-testid={`plate-${index}`} onClick={onRemove ? () => onRemove(index) : undefined} style={onRemove ? { cursor: 'pointer' } : undefined}>
      <rect x={x} y={cy - h / 2} width={w} height={h} rx={Math.min(3, w / 3)} fill={color} stroke={light ? '#8E979D' : undefined} strokeWidth={light ? 1 : undefined} />
      {w >= 7 && (
        <rect x={x + w * 0.3} y={cy - h * 0.42} width={Math.max(1.5, w * 0.16)} height={h * 0.84} rx={1} fill={light ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.17)'} />
      )}
    </g>
  );
}

/** 杠铃图：片按重量画大小，按设置里的颜色和厚度画；点杆上的片拿掉一对 */
export function BarbellSvg({ perSide, eq, width: W, height: H, onRemove }: {
  perSide: number[]; eq: Equipment; width: number; height: number; onRemove?: (index: number) => void;
}) {
  const cy = H / 2, a = W * 0.3, b = W * 0.7, k = H / 88;
  const wMax = Math.max(1, ...eq.plates.map(p => p.weight), ...perSide);
  const sw = Math.max(2, 6 * k), sl = Math.max(4, 10 * k), cw = Math.max(3, 8 * k), ch = Math.max(8, 22 * k), gap = Math.max(1, 2 * k);
  const dims = (w: number) => {
    const p = eq.plates.find(x => Math.abs(x.weight - w) < 1e-9);
    return { h: H * (0.42 + 0.54 * Math.sqrt(w / wMax)), w: Math.max(4, 11 * k * (p ? p.thickness : 1)), c: p ? p.color : GONE_PLATE };
  };
  const right: PlateProps[] = [];
  const left: PlateProps[] = [];
  let x = b + cw + gap;
  perSide.forEach((w, i) => { const d = dims(w); right.push({ x, cy, w: d.w, h: d.h, color: d.c, index: i, onRemove }); x += d.w + gap; });
  x = a - cw - gap;
  perSide.forEach((w, i) => { const d = dims(w); x -= d.w; left.push({ x, cy, w: d.w, h: d.h, color: d.c, index: i, onRemove }); x -= gap; });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', maxWidth: W, height: 'auto' }} role="img" aria-label="杠铃">
      <rect x={a} y={cy - sw / 2} width={b - a} height={sw} rx={sw / 2} fill="#A9B1B6" />
      <rect x={2} y={cy - sl / 2} width={Math.max(0, a - cw - 2)} height={sl} rx={sl / 2.5} fill="#C3C9CD" />
      <rect x={b + cw} y={cy - sl / 2} width={Math.max(0, W - b - cw - 2)} height={sl} rx={sl / 2.5} fill="#C3C9CD" />
      <rect x={a - cw} y={cy - ch / 2} width={cw} height={ch} rx={2} fill="#7D868C" />
      <rect x={b} y={cy - ch / 2} width={cw} height={ch} rx={2} fill="#7D868C" />
      {right.map(p => <Plate key={'r' + p.index} {...p} />)}
      {left.map(p => <Plate key={'l' + p.index} {...p} />)}
    </svg>
  );
}

/** 片的侧面：编辑的这一片和 5 磅片并排 */
export function PlateSideView({ weight, color, thickness, refColor, maxWeight }: { weight: number; color: string; thickness: number; refColor: string; maxWeight: number }) {
  const W = 210, H = 66, cy = H / 2, wMax = Math.max(maxWeight, weight, 5);
  const rh = H * (0.42 + 0.54 * Math.sqrt(5 / wMax)), rw = 11;
  const nh = H * (0.42 + 0.54 * Math.sqrt(Math.max(weight, 0.5) / wMax)), nw = 11 * thickness;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', maxWidth: W, height: 'auto' }} role="img" aria-label="侧面预览">
      <rect x={0} y={cy - 5} width={W} height={10} rx={4} fill="#C3C9CD" />
      <Plate x={46} cy={cy} w={rw} h={rh} color={refColor} index={0} />
      <Plate x={46 + rw + 46} cy={cy} w={nw} h={nh} color={color} index={1} />
    </svg>
  );
}
