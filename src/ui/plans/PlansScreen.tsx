import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { db } from '../../data/db';
import { getMeta, renameExercise, saveMeta, savePlan } from '../../data/repo';
import { normalizeName, sameName } from '../../domain/names';
import { copyPlan, duplicateInPlan, moveExercise, nameCollision, replacePlan } from '../../domain/plans';
import type { ExerciseTemplate, Plan } from '../../domain/types';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { EquipIcon, Icon } from '../kit/Icons';
import { PageHeader } from '../kit/PageHeader';
import { useSaver } from '../kit/useSaver';
import { ExerciseEditor } from './ExerciseEditor';
import { NewPlanDialog, RenamePlanDialog } from './NewPlanDialog';
import css from './plans.module.css';

type Ask =
  | { kind: 'merge'; name: string; next: Plan; oldName: string | null }
  | { kind: 'rename'; name: string; next: Plan; oldName: string }
  | { kind: 'delete'; name: string; next: Plan };

interface Drag { from: number; to: number; centers: number[] }

export function PlansScreen() {
  const save = useSaver();
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const meta = useLiveQuery(() => getMeta(db), []);
  const sessions = useLiveQuery(() => db.sessions.toArray(), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ index: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [newPlan, setNewPlan] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  if (!plans || !meta || !sessions) return <div className={css.screen} data-testid="screen-plans" />;

  const active = meta.rotation.map(id => plans.find(p => p.id === id)).filter((p): p is Plan => !!p && !p.archived);
  const archived = plans.filter(p => p.archived).sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));
  const plan = plans.find(p => p.id === selectedId) ?? active[0] ?? archived[0] ?? null;
  const readOnly = !!plan?.archived;

  const closeEditor = () => { setEditing(null); setError(null); };
  const commit = (work: Promise<unknown>) => { save(work); closeEditor(); setAsk(null); };

  const saveExercise = (t: ExerciseTemplate) => {
    if (!plan || !editing) return;
    const idx = editing.index;
    const name = normalizeName(t.name);
    if (!name) { setError('名字不能空着'); return; }
    if (duplicateInPlan(name, plan, idx)) { setError(`这个计划里已经有「${name}」了`); return; }
    const tpl = { ...t, name };
    const next: Plan = idx === null
      ? { ...plan, exercises: [...plan.exercises, tpl] }
      : { ...plan, exercises: plan.exercises.map((e, k) => (k === idx ? tpl : e)) };
    const oldName = idx === null ? null : plan.exercises[idx].name;
    const renamed = oldName !== null && !sameName(oldName, name);
    if (idx === null || renamed) {
      const hit = nameCollision(name, plans, { planId: plan.id, index: idx ?? -1 });
      if (hit) { setAsk({ kind: 'merge', name, next, oldName: renamed ? oldName : null }); return; }
    }
    if (renamed && sessions.some(s => s.entries.some(e => sameName(e.name, oldName!)))) {
      setAsk({ kind: 'rename', name, next, oldName: oldName! });
      return;
    }
    commit(savePlan(db, next));
  };

  const withRename = async (oldName: string | null, name: string, next: Plan) => {
    if (oldName) await renameExercise(db, oldName, name);
    await savePlan(db, next);
  };

  const create = (oldId: string, copyFrom: boolean, letter: string, name: string) => {
    const old = plans.find(p => p.id === oldId);
    if (!old) return;
    const fresh = copyPlan(copyFrom ? old : null, letter, name);
    const r = replacePlan(meta.rotation, plans, oldId, fresh, Date.now());
    setNewPlan(false);
    setSelectedId(fresh.id);
    save(db.transaction('rw', db.plans, db.meta, async () => {
      await db.plans.bulkPut(r.plans);
      await saveMeta(db, { rotation: r.rotation });
    }));
  };

  const onGripDown = (e: ReactPointerEvent, i: number) => {
    if (readOnly) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const centers = rowRefs.current.slice(0, plan?.exercises.length ?? 0).map(r => {
      const b = r?.getBoundingClientRect();
      return b ? b.top + b.height / 2 : 0;
    });
    setDrag({ from: i, to: i, centers });
  };
  const onGripMove = (e: ReactPointerEvent) => {
    if (!drag) return;
    const to = drag.centers.filter((c, j) => j !== drag.from && c < e.clientY).length;
    if (to !== drag.to) setDrag({ ...drag, to });
  };
  const onGripUp = () => {
    if (!drag || !plan) return;
    if (drag.to !== drag.from) save(savePlan(db, moveExercise(plan, drag.from, drag.to)));
    setDrag(null);
  };

  const shown = plan ? (drag ? moveExercise(plan, drag.from, drag.to) : plan).exercises : [];
  const letters = active.map(p => p.letter);

  return (
    <div className={css.screen} data-testid="screen-plans">
      <PageHeader title="训练计划" />
      <div className={css.body}>
        <div className={css.left}>
          <div className={css.k}>正在用</div>
          <div className={css.cards} data-testid="active-plans">
            {active.map(p => (
              <button key={p.id} type="button" className={`${css.pcard} ${plan?.id === p.id ? css.on : ''}`} onClick={() => setSelectedId(p.id)}>
                <span className={`num ${css.pbadge}`}>{p.letter}</span>
                <span className={css.pnm}>{p.name}<small>{p.exercises.length} 个动作</small></span>
              </button>
            ))}
          </div>
          {letters.length > 0 && (
            <div className={css.rot}>按顺序轮换：<b>{[...letters, letters[0]].join(' → ')}</b> …<br />下一次该练的 = 最近一次练的下一个。</div>
          )}
          <button type="button" className={css.newp} onClick={() => setNewPlan(true)}><Icon name="swap" size={16} />换新计划</button>
          <div className={css.k}>旧计划（留档）</div>
          <div className={css.cards} data-testid="archived-plans">
            {archived.length === 0 && <div className={css.arch}>还没有。换新计划时，换下来的计划会放在这里，记录都还在。</div>}
            {archived.map(p => (
              <button key={p.id} type="button" className={`${css.pcard} ${plan?.id === p.id ? css.on : ''}`} onClick={() => setSelectedId(p.id)}>
                <span className={`num ${css.pbadge} ${css.gray}`}>{p.letter}</span>
                <span className={css.pnm}>{p.name}<small>{p.exercises.length} 个动作 · 留档</small></span>
              </button>
            ))}
          </div>
        </div>
        <div className={css.right}>
          {plan && (
            <>
              <div className={css.plH}>
                <span className={`num ${css.pbadge} ${readOnly ? css.gray : ''}`}>{plan.letter}</span>
                <span className={css.plName}>{plan.name}</span>
                {readOnly ? <span className={css.tag}>留档，只能看</span>
                  : <button type="button" className={css.ren} onClick={() => setRenaming(true)}><Icon name="edit" size={16} />改名</button>}
                <span className={css.hint}>{readOnly ? '' : '按住左边的点点拖动换顺序；改动从下次训练开始生效'}</span>
              </div>
              {shown.map((t, i) => (
                <div key={t.name} ref={el => { rowRefs.current[i] = el; }} className={`${css.exrow} ${drag && drag.to === i ? css.dragging : ''}`} data-testid={`plan-ex-${i}`}>
                  {!readOnly && (
                    <span className={css.grip} aria-label="拖动换顺序" role="img"
                      onPointerDown={e => onGripDown(e, i)} onPointerMove={onGripMove} onPointerUp={onGripUp} onPointerCancel={() => setDrag(null)}>
                      <Icon name="grip" size={20} />
                    </span>
                  )}
                  <button type="button" className={css.exmain} disabled={readOnly} onClick={() => { setError(null); setEditing({ index: i }); }}>
                    <span className={`num ${css.kk}`}>{i + 1}</span>
                    <EquipIcon kind={t.equipment} />
                    <span className={css.nm}><b>{t.name}</b><small>{[t.rest, t.note].filter(Boolean).join(' · ')}{t.equipment === 'band' ? (t.bandUse === 'assist' ? ' · 辅助减重' : ' · 单独用') : ''}</small></span>
                    <span className={`num ${css.sr}`}>{t.sets} × {t.reps}{t.atLeast ? '+' : ''}</span>
                  </button>
                </div>
              ))}
              {!readOnly && <button type="button" className={css.addex} onClick={() => { setError(null); setEditing({ index: null }); }}>+ 添加动作</button>}
            </>
          )}
        </div>
      </div>
      {editing && plan && (
        <ExerciseEditor
          key={editing.index ?? 'new'}
          template={editing.index === null ? null : plan.exercises[editing.index]}
          error={error}
          onSave={saveExercise}
          onDelete={editing.index === null ? null : () => {
            const idx = editing.index!;
            setAsk({ kind: 'delete', name: plan.exercises[idx].name, next: { ...plan, exercises: plan.exercises.filter((_, k) => k !== idx) } });
          }}
          onClose={closeEditor}
        />
      )}
      {ask?.kind === 'merge' && (
        <ConfirmDialog text={`要和「${ask.name}」的记录合在一起吗？`} detail="合在一起以后，两边的记录都算这一个动作的。"
          okLabel="合在一起" onOk={() => commit(withRename(ask.oldName, ask.name, ask.next))} onCancel={() => setAsk(null)} />
      )}
      {ask?.kind === 'rename' && (
        <ConfirmDialog text="以前的记录也一起改名？" detail={`「${ask.oldName}」的记录会改成「${ask.name}」，历史不会断开。如果是换了练法（比如深蹲换成分腿蹲），选“只改计划”，旧记录留在原来的名字下。`}
          okLabel="一起改" cancelLabel="只改计划"
          onOk={() => commit(withRename(ask.oldName, ask.name, ask.next))}
          onCancel={() => commit(savePlan(db, ask.next))}
          onDismiss={() => setAsk(null)} />
      )}
      {ask?.kind === 'delete' && (
        <ConfirmDialog text={`删除「${ask.name}」？以前的记录还在。`} okLabel="删除这个动作" danger
          onOk={() => commit(savePlan(db, ask.next))} onCancel={() => setAsk(null)} />
      )}
      {newPlan && <NewPlanDialog plans={plans} rotation={meta.rotation} onCreate={create} onClose={() => setNewPlan(false)} />}
      {renaming && plan && (
        <RenamePlanDialog plan={plan} onClose={() => setRenaming(false)}
          onSave={(letter, name) => { setRenaming(false); save(savePlan(db, { ...plan, letter, name })); }} />
      )}
    </div>
  );
}
