import { fmt } from '../../domain/num';

/** 一只哑铃：两头大小按拨盘数 */
export function DumbbellSvg({ left: L, right: R, width: W, height: H, labels }: { left: number; right: number; width: number; height: number; labels?: boolean }) {
  const cy = H / 2, hw = W * 0.17;
  const top = Math.max(52.5, L, R);
  const end = (v: number) => ({ h: H * (0.5 + 0.46 * Math.sqrt(v / top)), w: W * (0.09 + 0.2 * (v / top)) });
  const eL = end(L), eR = end(R);
  const fs = Math.round(H * 0.28);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', maxWidth: W, height: 'auto' }} role="img" aria-label="哑铃">
      <rect x={W / 2 - hw - 2} y={cy - H * 0.07} width={2 * hw + 4} height={H * 0.14} rx={H * 0.07} fill="#8A939A" />
      <rect x={W / 2 - hw - eL.w} y={cy - eL.h / 2} width={eL.w} height={eL.h} rx={Math.min(8, eL.w / 3)} fill="#2B3035" />
      <rect x={W / 2 + hw} y={cy - eR.h / 2} width={eR.w} height={eR.h} rx={Math.min(8, eR.w / 3)} fill="#2B3035" />
      {labels && (
        <>
          <text x={W / 2 - hw - eL.w / 2} y={cy + fs * 0.36} fill="#fff" fontFamily="Barlow Condensed, sans-serif" fontWeight={700} fontSize={fs} textAnchor="middle">{fmt(L)}</text>
          <text x={W / 2 + hw + eR.w / 2} y={cy + fs * 0.36} fill="#fff" fontFamily="Barlow Condensed, sans-serif" fontWeight={700} fontSize={fs} textAnchor="middle">{fmt(R)}</text>
        </>
      )}
    </svg>
  );
}
