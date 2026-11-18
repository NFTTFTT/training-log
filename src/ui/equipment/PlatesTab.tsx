import { useState } from 'react';
import { fmt } from '../../domain/num';
import type { Equipment, PlateType } from '../../domain/types';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { Icon } from '../kit/Icons';
import { PlateDisc } from '../kit/PlateDisc';
import { PlateEditor } from './PlateEditor';
import css from './equipment.module.css';

function newPlateId(weight: number): string {
  const rnd = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `p${weight}-${rnd}`;
}

/** 重量片：左边清单，右边编辑 */
export function PlatesTab({ eq, onSave }: { eq: Equipment; onSave: (eq: Equipment) => void }) {
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PlateType | null>(null);
  const list = [...eq.plates].sort((a, b) => b.weight - a.weight);
  const current = editing?.id ? eq.plates.find(p => p.id === editing.id) ?? null : null;

  const save = (p: PlateType) => {
    const dup = eq.plates.find(x => x.weight === p.weight && x.id !== p.id);
    if (dup) { setError(`已经有 ${fmt(p.weight)} 磅的片了，在清单里点它改数量就行。`); return; }
    const plate = { ...p, id: p.id || newPlateId(p.weight) };
    const plates = p.id ? eq.plates.map(x => (x.id === p.id ? plate : x)) : [...eq.plates, plate];
    onSave({ ...eq, plates });
    setEditing(null);
    setError(null);
  };

  return (
    <div className={css.sbody}>
      <div className={css.slist}>
        {list.map((p, i) => (
          <button key={p.id} type="button" className={`${css.srow} ${editing?.id === p.id ? css.on : ''}`} data-testid={`plate-row-${i}`}
            onClick={() => { setError(null); setEditing({ id: p.id }); }}>
            <PlateDisc weight={p.weight} color={p.color} size={44} />
            <span className={css.sw}>
              <span className="num">{fmt(p.weight)}</span> 磅
              <small>一共 {p.count} 片 · 每侧最多 {Math.floor(p.count / 2)} 片 · 厚度 {fmt(p.thickness)}</small>
            </span>
            <Icon name="right" />
          </button>
        ))}
        <button type="button" className={`${css.sadd} ${editing && !editing.id ? css.on : ''}`} onClick={() => { setError(null); setEditing({ id: null }); }}>
          <Icon name="plus" size={18} />添加重量片
        </button>
        <p className={css.snote}>改了片以后，训练画面里“还能加几片”、杠铃图、按总重调能调到的重量，都按新的清单算。以前的记录不会变。</p>
      </div>
      {editing && (
        <PlateEditor key={editing.id ?? 'new'} plate={current} eq={eq} error={error} onSave={save}
          onDelete={current ? () => setConfirmDelete(current) : null}
          onCancel={() => { setEditing(null); setError(null); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog text={`删除 ${fmt(confirmDelete.weight)} 磅的片？`} detail="以前的记录还在，里面用到这种片的地方会画成灰色。" okLabel="删除这种片" danger
          onCancel={() => setConfirmDelete(null)}
          onOk={() => { onSave({ ...eq, plates: eq.plates.filter(p => p.id !== confirmDelete.id) }); setConfirmDelete(null); setEditing(null); }} />
      )}
    </div>
  );
}
