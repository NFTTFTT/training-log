import { useState } from 'react';
import type { Plan } from '../../domain/types';
import { Seg } from '../kit/Seg';
import css from './plans.module.css';

/** 换新计划：换掉哪个、复制还是从空白开始、新字母和名字 */
export function NewPlanDialog({ plans, rotation, onCreate, onClose }: {
  plans: Plan[]; rotation: string[];
  onCreate: (oldId: string, copyFrom: boolean, letter: string, name: string) => void; onClose: () => void;
}) {
  const active = rotation.map(id => plans.find(p => p.id === id)).filter((p): p is Plan => !!p);
  const [oldId, setOldId] = useState(active[0]?.id ?? '');
  const old = active.find(p => p.id === oldId);
  const [copy, setCopy] = useState(true);
  const [letter, setLetter] = useState(old?.letter ?? '');
  const [name, setName] = useState(old?.name ?? '');
  const pick = (p: Plan) => { setOldId(p.id); setLetter(p.letter); setName(p.name); };
  return (
    <div className={css.scrim} onClick={onClose}>
      <div className={css.dialog} role="dialog" aria-label="换新计划" onClick={e => e.stopPropagation()}>
        <div className={css.seH}>换新计划</div>
        <div className={css.fld}>
          <span className={css.fl}>换掉哪个（换下来的进“旧计划”，记录都还在）</span>
          <div className={css.qp}>
            {active.map(p => (
              <button key={p.id} type="button" className={`${css.q} ${p.id === oldId ? css.on : ''}`} aria-pressed={p.id === oldId} onClick={() => pick(p)}>
                {p.letter} · {p.name}
              </button>
            ))}
          </div>
        </div>
        <div className={css.fld}>
          <span className={css.fl}>新计划</span>
          <Seg big options={[{ value: 'copy', label: '复制现在的计划再改' }, { value: 'blank', label: '从空白开始' }]}
            value={copy ? 'copy' : 'blank'} onChange={v => setCopy(v === 'copy')} />
        </div>
        <div className={css.fr}>
          <label className={css.fld}>
            <span className={css.fl}>字母</span>
            <input className={`${css.input} ${css.short}`} aria-label="新计划的字母" value={letter} maxLength={3} onChange={e => setLetter(e.target.value)} />
          </label>
          <label className={`${css.fld} ${css.grow}`}>
            <span className={css.fl}>名字</span>
            <input className={css.input} aria-label="新计划的名字" value={name} onChange={e => setName(e.target.value)} />
          </label>
        </div>
        <div className={css.seAct}>
          <span className={css.grow} />
          <button type="button" className={css.cancel} onClick={onClose}>取消</button>
          <button type="button" className={css.save} disabled={!oldId || !name.trim()} onClick={() => onCreate(oldId, copy, letter.trim() || (old?.letter ?? ''), name.trim())}>换上新计划</button>
        </div>
      </div>
    </div>
  );
}

/** 改计划的字母和名字（只改计划，不改旧训练里存的快照） */
export function RenamePlanDialog({ plan, onSave, onClose }: { plan: Plan; onSave: (letter: string, name: string) => void; onClose: () => void }) {
  const [letter, setLetter] = useState(plan.letter);
  const [name, setName] = useState(plan.name);
  return (
    <div className={css.scrim} onClick={onClose}>
      <div className={css.dialog} role="dialog" aria-label="改计划的名字" onClick={e => e.stopPropagation()}>
        <div className={css.seH}>改计划的名字</div>
        <div className={css.fr}>
          <label className={css.fld}>
            <span className={css.fl}>字母</span>
            <input className={`${css.input} ${css.short}`} aria-label="计划字母" value={letter} maxLength={3} onChange={e => setLetter(e.target.value)} />
          </label>
          <label className={`${css.fld} ${css.grow}`}>
            <span className={css.fl}>名字</span>
            <input className={css.input} aria-label="计划名字" value={name} onChange={e => setName(e.target.value)} />
          </label>
        </div>
        <span className={css.fh}>以前的训练记录里存的还是当时的名字。</span>
        <div className={css.seAct}>
          <span className={css.grow} />
          <button type="button" className={css.cancel} onClick={onClose}>取消</button>
          <button type="button" className={css.save} disabled={!name.trim() || !letter.trim()} onClick={() => onSave(letter.trim(), name.trim())}>保存</button>
        </div>
      </div>
    </div>
  );
}
