import { useState } from 'react';
import { fmt } from '../../domain/num';
import { BAND_COLORS } from '../../domain/seed';
import type { Band, Equipment } from '../../domain/types';
import { inkOn } from '../kit/color';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { Icon } from '../kit/Icons';
import { Stepper } from '../kit/Stepper';
import css from './equipment.module.css';

function BandEditor({ band, onSave, onDelete, onCancel }: { band: Band | null; onSave: (b: Band) => void; onDelete: (() => void) | null; onCancel: () => void }) {
  const [b, setB] = useState<Band>(band ?? { id: '', weight: 10, color: BAND_COLORS[0].color, colorName: BAND_COLORS[0].name });
  const set = (patch: Partial<Band>) => setB(x => ({ ...x, ...patch }));
  return (
    <div className={css.sedit} data-testid="band-editor">
      <div className={css.seH}>{band ? `改 ${fmt(band.weight)} 磅${band.colorName}` : '添加弹力绳'}</div>
      <div className={css.fld}>
        <span className={css.fl}>拉力（磅）</span>
        <span data-testid="band-weight">
          <Stepper big value={fmt(b.weight)} onMinus={() => set({ weight: b.weight - 5 })} onPlus={() => set({ weight: b.weight + 5 })} minusDisabled={b.weight <= 5} />
        </span>
      </div>
      <div className={css.fld}>
        <span className={css.fl}>颜色</span>
        <div className={css.cols}>
          {BAND_COLORS.map(c => (
            <button key={c.color + c.name} type="button" aria-label={c.name} aria-pressed={b.color === c.color} className={`${css.cs} ${b.color === c.color ? css.on : ''}`}
              onClick={() => set({ color: c.color, colorName: c.name })}>
              <i style={{ background: c.color }} />
            </button>
          ))}
        </div>
      </div>
      <label className={css.fld}>
        <span className={css.fl}>颜色名</span>
        <input className={css.input} aria-label="颜色名" value={b.colorName} onChange={e => set({ colorName: e.target.value })} />
      </label>
      <div className={css.seAct}>
        {onDelete && <button type="button" className={css.del} onClick={onDelete}>删除</button>}
        <span className={css.grow} />
        <button type="button" className={css.cancel} onClick={onCancel}>取消</button>
        <button type="button" className={css.save} disabled={!b.colorName.trim()} onClick={() => onSave({ ...b, colorName: b.colorName.trim() })}>保存</button>
      </div>
    </div>
  );
}

/** 弹力绳：清单（颜色、拉力、颜色名），可改、可加 */
export function BandsTab({ eq, onSave }: { eq: Equipment; onSave: (eq: Equipment) => void }) {
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Band | null>(null);
  const current = editing?.id ? eq.bands.find(b => b.id === editing.id) ?? null : null;
  const save = (b: Band) => {
    const id = b.id || `b${b.weight}-${Math.random().toString(36).slice(2, 8)}`;
    const band = { ...b, id };
    onSave({ ...eq, bands: b.id ? eq.bands.map(x => (x.id === b.id ? band : x)) : [...eq.bands, band] });
    setEditing(null);
  };
  return (
    <div className={css.sbody}>
      <div className={css.slist}>
        {eq.bands.map(b => (
          <button key={b.id} type="button" className={`${css.srow} ${editing?.id === b.id ? css.on : ''}`} onClick={() => setEditing({ id: b.id })}>
            <span className={`num ${css.band}`} style={{ background: b.color, color: inkOn(b.color) }}>{fmt(b.weight)}</span>
            <span className={css.sw}><span className="num">{fmt(b.weight)}</span> 磅<small>{b.colorName}</small></span>
            <Icon name="right" />
          </button>
        ))}
        <button type="button" className={css.sadd} onClick={() => setEditing({ id: null })}><Icon name="plus" size={18} />添加弹力绳</button>
        <p className={css.snote}>几根叠着用时，总拉力 = 它们相加。删掉的弹力绳不影响以前的记录。</p>
      </div>
      {editing && (
        <BandEditor key={editing.id ?? 'new'} band={current} onSave={save} onCancel={() => setEditing(null)}
          onDelete={current ? () => setConfirmDelete(current) : null} />
      )}
      {confirmDelete && (
        <ConfirmDialog text={`删除 ${fmt(confirmDelete.weight)} 磅${confirmDelete.colorName}？`} detail="以前的记录还在。" okLabel="删除这根" danger
          onCancel={() => setConfirmDelete(null)}
          onOk={() => { onSave({ ...eq, bands: eq.bands.filter(b => b.id !== confirmDelete.id) }); setConfirmDelete(null); setEditing(null); }} />
      )}
    </div>
  );
}
