import { useState } from 'react';
import { REST_OPTIONS } from '../../domain/seed';
import type { BandUse, EquipmentKind, ExerciseTemplate } from '../../domain/types';
import { Seg } from '../kit/Seg';
import { Stepper } from '../kit/Stepper';
import { Toggle } from '../kit/Toggle';
import css from './plans.module.css';

export const NEW_EXERCISE: ExerciseTemplate = {
  name: '', equipment: 'barbell', bandUse: 'solo', sets: 3, reps: 10, atLeast: false, rest: '1~2 分钟', note: '',
};

/** 点一个动作，右侧弹出编辑 */
export function ExerciseEditor({ template, onSave, onDelete, onClose, error }: {
  template: ExerciseTemplate | null; onSave: (t: ExerciseTemplate) => void; onDelete: (() => void) | null; onClose: () => void;
  error?: string | null;
}) {
  const [t, setT] = useState<ExerciseTemplate>(template ?? NEW_EXERCISE);
  const set = (patch: Partial<ExerciseTemplate>) => setT(x => ({ ...x, ...patch }));
  const title = template ? '编辑动作' : '添加动作';
  return (
    <div className={css.sideScrim} onClick={onClose}>
      <aside className={css.sedit} role="dialog" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className={css.seH}>{title}</div>
        <label className={css.fld}>
          <span className={css.fl}>名字</span>
          <input className={css.input} aria-label="名字" value={t.name} placeholder="比如 杠铃深蹲" onChange={e => set({ name: e.target.value })} />
        </label>
        {error && <div className={css.err} role="alert">{error}</div>}
        <div className={css.fld}>
          <span className={css.fl}>器械</span>
          <Seg big options={[{ value: 'barbell', label: '杠铃' }, { value: 'dumbbell', label: '哑铃' }, { value: 'band', label: '弹力绳' }]}
            value={t.equipment} onChange={(v: EquipmentKind) => set({ equipment: v })} />
        </div>
        {t.equipment === 'band' && (
          <div className={css.fld}>
            <span className={css.fl}>弹力绳用法</span>
            <Seg big options={[{ value: 'solo', label: '单独用' }, { value: 'assist', label: '辅助减重' }]}
              value={t.bandUse} onChange={(v: BandUse) => set({ bandUse: v })} />
            {t.bandUse === 'assist' && <span className={css.fh}>辅助减重：拉力越小越难，“加重”是换更轻的绳</span>}
          </div>
        )}
        <div className={css.fr}>
          <div className={css.fld}>
            <span className={css.fl}>组数</span>
            <span data-testid="sets-stepper">
              <Stepper value={String(t.sets)} onMinus={() => set({ sets: t.sets - 1 })} onPlus={() => set({ sets: t.sets + 1 })} minusDisabled={t.sets <= 1} plusDisabled={t.sets >= 12} />
            </span>
          </div>
          <div className={css.fld}>
            <span className={css.fl}>每组次数</span>
            <span data-testid="reps-stepper">
              <Stepper value={`${t.reps}${t.atLeast ? '+' : ''}`} onMinus={() => set({ reps: t.reps - 1 })} onPlus={() => set({ reps: t.reps + 1 })} minusDisabled={t.reps <= 1} plusDisabled={t.reps >= 30} />
            </span>
          </div>
        </div>
        <Toggle on={t.atLeast} onChange={on => set({ atLeast: on })} label="至少 N 次，做到力竭" hint="打开后显示成 N+" />
        <div className={css.fld}>
          <span className={css.fl}>组间休息（只是显示，不计时）</span>
          <div className={css.qp}>
            {REST_OPTIONS.map(r => (
              <button key={r} type="button" className={`${css.q} ${t.rest === r ? css.on : ''}`} aria-pressed={t.rest === r} onClick={() => set({ rest: r })}>{r}</button>
            ))}
          </div>
        </div>
        <label className={css.fld}>
          <span className={css.fl}>备注</span>
          <input className={css.input} aria-label="备注" value={t.note} placeholder="比如 每组力竭" onChange={e => set({ note: e.target.value })} />
        </label>
        <div className={css.seAct}>
          {onDelete && <button type="button" className={css.del} onClick={onDelete}>删除</button>}
          <span className={css.grow} />
          <button type="button" className={css.cancel} onClick={onClose}>取消</button>
          <button type="button" className={css.save} onClick={() => onSave(t)}>保存</button>
        </div>
      </aside>
    </div>
  );
}
