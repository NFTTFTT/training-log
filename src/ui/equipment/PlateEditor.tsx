import { useState } from 'react';
import { fmt, r2 } from '../../domain/num';
import { PLATE_COLORS } from '../../domain/seed';
import type { Equipment, PlateType, Thickness } from '../../domain/types';
import { PlateSideView } from '../kit/BarbellSvg';
import { PlateDisc } from '../kit/PlateDisc';
import { Seg } from '../kit/Seg';
import { Stepper } from '../kit/Stepper';
import css from './equipment.module.css';

const QUICK = [2.5, 5, 10, 15, 25, 35, 45];
const THICK: Thickness[] = [1, 1.5, 2, 3];

/** 编辑一种重量片：重量、数量、颜色、厚度 */
export function PlateEditor({ plate, eq, error, onSave, onDelete, onCancel }: {
  plate: PlateType | null; eq: Equipment; error: string | null;
  onSave: (p: PlateType) => void; onDelete: (() => void) | null; onCancel: () => void;
}) {
  const [p, setP] = useState<PlateType>(plate ?? { id: '', weight: 10, count: 2, color: PLATE_COLORS[0].color, thickness: 1 });
  const set = (patch: Partial<PlateType>) => setP(x => ({ ...x, ...patch }));
  const five = eq.plates.find(x => x.weight === 5);
  const maxWeight = Math.max(5, ...eq.plates.map(x => x.weight));
  return (
    <div className={css.sedit} data-testid="plate-editor">
      <div className={css.seH}>{plate ? `改 ${fmt(plate.weight)} 磅的片` : '添加重量片'}</div>
      <div className={css.sePv}>
        <PlateDisc weight={p.weight} color={p.color} size={46} />
        <span className={css.side}>
          <PlateSideView weight={p.weight} color={p.color} thickness={p.thickness} refColor={five?.color ?? '#23272B'} maxWeight={maxWeight} />
          <small>侧面：左边是 5 磅片，右边是这一片</small>
        </span>
      </div>
      <div className={css.fld}>
        <span className={css.fl}>重量（磅）</span>
        <span data-testid="weight-stepper">
          <Stepper big value={fmt(p.weight)} onMinus={() => set({ weight: r2(p.weight - 0.5) })} onPlus={() => set({ weight: r2(p.weight + 0.5) })} minusDisabled={p.weight <= 0.5} />
        </span>
        <div className={css.qp}>
          {QUICK.map(w => (
            <button key={w} type="button" className={`num ${css.q} ${p.weight === w ? css.on : ''}`} aria-pressed={p.weight === w} onClick={() => set({ weight: w })}>{fmt(w)}</button>
          ))}
        </div>
      </div>
      {error && <div className={css.err} role="alert">{error}</div>}
      <div className={css.fld}>
        <span className={css.fl}>一共几片 <b>每侧最多 {Math.floor(p.count / 2)} 片</b></span>
        <span data-testid="count-stepper">
          <Stepper value={String(p.count)} onMinus={() => set({ count: p.count - 1 })} onPlus={() => set({ count: p.count + 1 })} minusDisabled={p.count <= 1} plusDisabled={p.count >= 20} />
        </span>
        {p.count % 2 === 1 && <span className={css.fh}>单出来的 1 片配不成对</span>}
      </div>
      <div className={css.fld}>
        <span className={css.fl}>颜色</span>
        <div className={css.cols}>
          {PLATE_COLORS.map(c => (
            <button key={c.color} type="button" aria-label={c.name} aria-pressed={p.color === c.color} className={`${css.cs} ${p.color === c.color ? css.on : ''}`} onClick={() => set({ color: c.color })}>
              <i style={{ background: c.color }} />
            </button>
          ))}
        </div>
      </div>
      <div className={css.fld}>
        <span className={css.fl}>厚度（相当于几片现在的小片厚）</span>
        <Seg big options={THICK.map(t => ({ value: t, label: `${t} 片` }))} value={p.thickness} onChange={(t: Thickness) => set({ thickness: t })} />
      </div>
      <div className={css.seAct}>
        {onDelete && <button type="button" className={css.del} onClick={onDelete}>删除</button>}
        <span className={css.grow} />
        <button type="button" className={css.cancel} onClick={onCancel}>取消</button>
        <button type="button" className={css.save} onClick={() => onSave(p)}>保存</button>
      </div>
    </div>
  );
}
