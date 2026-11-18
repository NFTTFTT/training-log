import { addPlate, removeAt, removeOne, roomFor, sideThickness, stepBarbell } from '../../domain/barbell';
import { makeBarbellLoad } from '../../domain/load';
import { fmt } from '../../domain/num';
import type { Equipment, Load } from '../../domain/types';
import { BarbellSvg } from '../kit/BarbellSvg';
import { GONE_PLATE } from '../kit/color';
import { Icon } from '../kit/Icons';
import { PlateDisc } from '../kit/PlateDisc';
import { Stepper } from '../kit/Stepper';
import css from './load.module.css';

const EPS = 1e-9;

/** 杠铃：杠铃图、按总重调、每种片一个小块 */
export function BarbellPanel({ load, refSide, eq, onLoad }: { load: Load | null; refSide: number[]; eq: Equipment; onLoad: (load: Load) => void }) {
  const side = load && load.kind === 'barbell' ? load.perSide : [];
  const total = load && load.kind === 'barbell' ? load.total : eq.bar.weight;
  const set = (next: number[]) => onLoad(makeBarbellLoad(next, eq));
  const down = stepBarbell(side, -1, refSide, eq);
  const up = stepBarbell(side, 1, refSide, eq);
  const kinds = [...eq.plates].sort((a, b) => b.weight - a.weight);
  const gone = [...new Set(side)].filter(w => !eq.plates.some(p => Math.abs(p.weight - w) < EPS));
  const cols = kinds.length + gone.length > 4 ? 2 : 1;
  const count = (w: number) => side.filter(x => Math.abs(x - w) < EPS).length;
  return (
    <div className={css.bbBody}>
      <div className={css.bbLeft}>
        <div className={css.k}>点杆上的片 = 拿掉一对</div>
        <BarbellSvg perSide={side} eq={eq} width={460} height={88} onRemove={i => set(removeAt(side, i))} />
        <div className={css.bt}>
          <span className={`num ${css.big2}`} data-testid="bb-total">{fmt(total)}</span>
          <span>磅</span>
          <span className={css.ps}>
            {side.length ? '每侧 ' + side.map(fmt).join(' + ') : '空杆'} · 厚度 {fmt(sideThickness(side, eq))}/{fmt(eq.bar.maxThickness)} · 含杆 {fmt(eq.bar.weight)}
          </span>
        </div>
        <div className={css.tw} data-testid="by-total">
          <span>按总重调</span>
          <Stepper value={fmt(total)} onMinus={() => set(down)} onPlus={() => set(up)}
            minusDisabled={down === side} plusDisabled={up === side} />
          <small>每点一次 ±1 磅（两侧各 ±0.5）</small>
        </div>
      </div>
      <div className={css.ptiles} data-cols={cols} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {kinds.map(p => {
          const n = count(p.weight);
          const room = roomFor(side, p.weight, eq);
          const status = room.why === 'ok' ? `可加 ${room.n}` : room.why === 'used-up' ? '用完了' : '挂不下';
          return (
            <div key={p.id} className={css.pt} data-testid={`tile-${p.weight}`}>
              <PlateDisc weight={p.weight} color={p.color} size={34} />
              <span className={css.pl}><b>{fmt(p.weight)} 磅</b><small>每侧 {n}，{status}</small></span>
              <button type="button" className={css.pm} aria-label={`拿掉一对 ${fmt(p.weight)} 磅`} disabled={n === 0} onClick={() => set(removeOne(side, p.weight))}><Icon name="minus" size={18} /></button>
              <button type="button" className={css.pm} aria-label={`加一对 ${fmt(p.weight)} 磅`} disabled={room.n === 0} onClick={() => set(addPlate(side, p.weight))}><Icon name="plus" size={18} /></button>
            </div>
          );
        })}
        {gone.map(w => (
          <div key={'gone' + w} className={`${css.pt} ${css.gone}`} data-testid={`tile-${w}`}>
            <PlateDisc weight={w} color={GONE_PLATE} size={34} />
            <span className={css.pl}><b>{fmt(w)} 磅</b><small>每侧 {count(w)}，清单里没有了</small></span>
            <button type="button" className={css.pm} aria-label={`拿掉一对 ${fmt(w)} 磅`} onClick={() => set(removeOne(side, w))}><Icon name="minus" size={18} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
