import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../../data/db';
import { keepScreenOn } from '../../data/device';
import { computePrefill, deleteSession, getEquipment, saveSession } from '../../data/repo';
import { bandCombos } from '../../domain/history';
import { findReference } from '../../domain/prefill';
import { makeBarbellLoad, makeDumbbellLoad } from '../../domain/load';
import {
  addDrop, addSet, applyLoad, completeSet, currentSetIndex, doneSetCount, endSession, finishEntry, goToEntry, openEntry, removeDrop,
  removeSet, reopenSet, sessionComplete, setPainPart, setReps, toggleFlag, toggleRp, updateDrop,
} from '../../domain/sessionOps';
import type { Equipment, EquipmentKind, Feel, Goal, Load, Session } from '../../domain/types';
import { navigate } from '../../router';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { SAVE_FAILED } from '../kit/useSaver';
import { useToast } from '../kit/Toast';
import { CurrentSet } from './CurrentSet';
import { ExerciseMenu } from './ExerciseMenu';
import { FinishPanel } from './FinishPanel';
import { LeaveDialog } from './LeaveDialog';
import { Ledger } from './Ledger';
import { LoadBar } from './LoadBar';
import { LoadPanel } from './LoadPanel';
import { TrainingHeader } from './TrainingHeader';
import css from './training.module.css';

/** 还没选过重量时，面板从这里开始：空杆 / 两侧最小的拨盘数；弹力绳一根都不选 */
function startingLoad(kind: EquipmentKind, eq: Equipment): Load | null {
  if (kind === 'barbell') return makeBarbellLoad([], eq);
  if (kind === 'dumbbell') {
    const d = Math.min(...eq.dumbbell.dials);
    return Number.isFinite(d) ? makeDumbbellLoad(d, d) : null;
  }
  return null;
}

interface LoadPanelState { setIndex: number; snapshot: (Load | null)[]; scope: 'rest' | 'one' }

/** “完成第 N 组”点完 600 毫秒内不再响应 */
const COMPLETE_LOCK_MS = 600;

/**
 * 这次训练的记录：画面手上的这一份是准的，每点一下就算出新的一份、马上显示、再写进数据库。
 * 不等数据库读回来，所以连点不会丢改动。
 * 写入一个接一个排队；有一次存不进去，就退回到最后一次存好的样子并提示“没保存上，请再点一次”，
 * 排在它后面还没写的也一起作废——这样再点一次就是重做同一个动作。
 */
function useLiveSession(sessionId: string) {
  const toast = useToast();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const live = useRef<Session | null>(null);
  const saved = useRef<Session | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const generation = useRef(0);
  const closed = useRef(false);   // 正在取消（或已经取消）：之后的改动不再显示、不再写库

  const commit = useCallback((next: Session) => {
    if (closed.current || next === live.current) return;
    live.current = next;
    setSession(next);
    const gen = generation.current;
    queue.current = queue.current.then(async () => {
      if (gen !== generation.current) return;
      try {
        await saveSession(db, next);
        saved.current = next;
      } catch (err) {
        console.error(err);
        generation.current++;
        live.current = saved.current;
        setSession(saved.current ?? null);
        toast(SAVE_FAILED);
      }
    });
  }, [toast]);

  const update = useCallback((fn: (s: Session) => Session) => {
    const cur = live.current;
    if (cur) commit(fn(cur));
  }, [commit]);

  /** 还没开始的动作：按“上次”预填（只算一次，之后固定） */
  const ensureOpen = useCallback(async (e: number) => {
    const cur = live.current;
    if (!cur || cur.status !== 'active' || cur.entries[e]?.status !== 'pending') return;
    try {
      const prefill = await computePrefill(db, cur, e);
      update(s => openEntry(s, e, prefill));
    } catch (err) {
      console.error(err);
      toast(SAVE_FAILED);
    }
  }, [update, toast]);

  useEffect(() => {
    let alive = true;
    live.current = null;
    saved.current = null;
    setSession(undefined);
    db.sessions.get(sessionId).then(s => {
      if (!alive) return;
      live.current = s ?? null;
      saved.current = s ?? null;
      setSession(s ?? null);
      if (s) void ensureOpen(s.currentEntry);
    }, err => {
      console.error(err);
      if (alive) setSession(null);
    });
    return () => { alive = false; };
  }, [sessionId, ensureOpen]);

  /**
   * 取消这次训练：先不再接受改动，等排着的保存写完（删不掉时库里和画面一样），再整个删掉。
   * 删掉了返回 true；删不掉时提示、恢复成可以接着练，返回 false。
   */
  const cancel = useCallback(async (): Promise<boolean> => {
    closed.current = true;
    await queue.current;
    try {
      await deleteSession(db, sessionId);
      return true;
    } catch (err) {
      console.error(err);
      closed.current = false;
      toast(CANCEL_FAILED);
      return false;
    }
  }, [sessionId, toast]);

  return { session, live, update, ensureOpen, cancel };
}

const CANCEL_FAILED = '没取消成功，请再试一次';
const CANCELLED = '这次训练已取消';

export function TrainingScreen({ sessionId }: { sessionId: string }) {
  const { session, live, update, ensureOpen, cancel } = useLiveSession(sessionId);
  const toast = useToast();
  const eq = useLiveQuery(() => getEquipment(db), []);
  const startedAt = session?.startedAt;
  const earlier = useLiveQuery(
    () => (startedAt === undefined ? Promise.resolve([] as Session[]) : db.sessions.where('startedAt').below(startedAt).toArray()),
    [startedAt],
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [panel, setPanel] = useState<'none' | 'finish'>('none');
  const [loadPanel, setLoadPanel] = useState<LoadPanelState | null>(null);
  const [editing, setEditing] = useState<number | null>(null);   // 正在改的一组已经做完的组
  const lastComplete = useRef(-Infinity);

  useEffect(() => keepScreenOn(), []);

  const openLoadPanel = (e: number, i: number) => {
    const cur = live.current;
    const en = cur?.entries[e];
    if (!cur || !en || !en.sets[i] || !eq) return;
    const snapshot = en.sets.map(x => x.load);
    setPanel('none');
    setLoadPanel({ setIndex: i, snapshot, scope: 'rest' });
    if (en.sets[i].load === null) {
      const start = startingLoad(en.equipment, eq);
      if (start) update(s => applyLoad(s, e, i, start, 'rest', snapshot));
    }
  };

  // 从没练过的动作：这组还没有重量时，面板自动打开
  const activeEntry = session ? session.entries[session.currentEntry] : undefined;
  const activeSet = activeEntry ? currentSetIndex(activeEntry) : -1;
  const needsLoad = !!session && session.status === 'active' && !!eq && activeSet >= 0 && activeEntry!.sets[activeSet].load === null;
  useEffect(() => {
    if (needsLoad && session) openLoadPanel(session.currentEntry, activeSet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsLoad, session?.currentEntry, activeSet]);

  if (session === undefined || !eq) return <div className={css.loading} data-testid="screen-train">正在打开…</div>;
  if (session === null) {
    return (
      <div className={css.loading} data-testid="screen-train">
        <p>找不到这次训练。</p>
        <button type="button" className={css.back} onClick={() => navigate({ name: 'home' })}><span aria-hidden="true">‹</span> 主菜单</button>
      </div>
    );
  }

  const e = session.currentEntry;
  const entry = session.entries[e];
  const reference = earlier ? findReference(earlier, entry.name, session) : null;
  // 正在做的那组：进行中的训练才有；以前的训练只能点做完的组来改
  const liveCurrent = session.status === 'active' ? currentSetIndex(entry) : -1;
  const current = editing !== null && entry.sets[editing] ? editing : liveCurrent;

  const goTo = (target: number) => {
    if (target < 0 || target >= session.entries.length) return;
    setMenuOpen(false);
    setPanel('none');
    setLoadPanel(null);
    setEditing(null);
    update(s => goToEntry(s, target));
    void ensureOpen(target);
  };

  const complete = (i: number) => {
    if (entry.sets[i]?.done) { setEditing(null); setLoadPanel(null); return; }   // 改好了
    const now = Date.now();
    if (now - lastComplete.current < COMPLETE_LOCK_MS) return;
    lastComplete.current = now;
    setLoadPanel(null);
    const before = live.current;
    update(s => completeSet(s, e, i));
    const after = live.current;
    if (after && after !== before) {
      const en = after.entries[e];
      if (en.sets.length > 0 && en.sets.every(x => x.done)) setPanel('finish');
    }
  };

  const saveFinish = (feel: Feel | null, goal: Goal) => {
    setPanel('none');
    update(s => finishEntry(s, e, feel, goal));
    const after = live.current;
    if (!after) return;
    if (after.status === 'active' && sessionComplete(after)) {
      update(endSession);
      navigate({ name: 'home' });
      return;
    }
    void ensureOpen(after.currentEntry);
  };

  const cancelTraining = async () => {
    setLeaving(false);
    if (await cancel()) {
      navigate({ name: 'home' });
      toast(CANCELLED);
    }
  };

  const endToday = () => {
    setConfirmEnd(false);
    update(endSession);
    navigate({ name: 'home' });
  };

  return (
    <div className={css.screen} data-testid="screen-train">
      <TrainingHeader
        session={session} index={e} menuOpen={menuOpen}
        onBack={() => {
          if (session.status !== 'active') { navigate({ name: 'home' }); return; }
          setMenuOpen(false);
          setLeaving(true);
        }}
        onMenu={() => setMenuOpen(o => !o)}
        onPrev={() => goTo(e - 1)} onNext={() => goTo(e + 1)}
      />
      <Ledger
        entry={entry} reference={reference} current={current}
        followFrom={loadPanel && loadPanel.scope === 'rest' ? loadPanel.setIndex : null}
        canFinish={entry.sets.length > 0}
        canAddSet={session.status === 'active'}
        onReopen={i => { setLoadPanel(null); setEditing(i); }}
        onRemoveSet={i => update(s => removeSet(s, e, i))}
        onAddSet={() => { if (entry.status !== 'pending') update(s => addSet(s, e)); }}
        onFinish={() => { setLoadPanel(null); setEditing(null); setPanel('finish'); }}
        renderCurrent={i => (
          <CurrentSet
            entry={entry} index={i} last={reference?.entry.sets[i] ?? null} eq={eq} panelOpen={loadPanel?.setIndex === i}
            onOpenPanel={() => (loadPanel?.setIndex === i ? setLoadPanel(null) : openLoadPanel(e, i))}
            onReps={n => { setLoadPanel(null); update(s => setReps(s, e, i, n)); }}
            onToggleRp={k => update(s => toggleRp(s, e, i, k))}
            onFlag={f => update(s => toggleFlag(s, e, i, f))}
            onPainPart={p => update(s => setPainPart(s, e, i, p))}
            onAddDrop={() => update(s => addDrop(s, e, i, eq))}
            onUpdateDrop={(d, drop) => update(s => updateDrop(s, e, i, d, drop))}
            onRemoveDrop={d => update(s => removeDrop(s, e, i, d))}
            onComplete={() => complete(i)}
            onRemoveSet={() => update(s => removeSet(s, e, i))}
            onUndo={() => { setEditing(null); setLoadPanel(null); update(s => reopenSet(s, e, i)); }}
          />
        )}
      />
      {panel === 'finish' ? (
        <FinishPanel
          key={e} entry={entry} eq={eq} lastFeel={reference?.entry.feel ?? null}
          initialGoal={entry.goal} initialFeel={entry.feel}
          onBack={() => setPanel('none')} onSave={saveFinish} armDelayMs={COMPLETE_LOCK_MS}
        />
      )
        : loadPanel && entry.sets[loadPanel.setIndex] ? (
          <LoadPanel
            entry={entry} setIndex={loadPanel.setIndex} eq={eq} snapshot={loadPanel.snapshot}
            lastLoad={reference?.entry.sets[loadPanel.setIndex]?.done ? reference.entry.sets[loadPanel.setIndex].load : null}
            bandHistory={entry.equipment === 'band' && earlier ? bandCombos(earlier, entry.name, 5) : []}
            scope={loadPanel.scope}
            onScope={sc => {
              const lp = loadPanel;
              setLoadPanel({ ...lp, scope: sc });
              const l = live.current?.entries[e].sets[lp.setIndex]?.load;
              if (l) update(s => applyLoad(s, e, lp.setIndex, l, sc, lp.snapshot));
            }}
            onLoad={l => update(s => applyLoad(s, e, loadPanel.setIndex, l, loadPanel.scope, loadPanel.snapshot))}
            onClose={() => setLoadPanel(null)}
          />
        ) : entry.sets.length > 0 ? (
          <LoadBar entry={entry} setIndex={current >= 0 ? current : entry.sets.length - 1} eq={eq}
            onOpen={current >= 0 ? () => openLoadPanel(e, current) : null} />
        ) : null}
      {menuOpen && (
        <ExerciseMenu
          session={session} index={e} onPick={goTo} onClose={() => setMenuOpen(false)}
          onEnd={session.status === 'active' ? () => { setMenuOpen(false); setConfirmEnd(true); } : null}
        />
      )}
      {leaving && (
        <LeaveDialog
          doneSets={doneSetCount(session)}
          onStay={() => setLeaving(false)}
          onKeep={() => { setLeaving(false); navigate({ name: 'home' }); }}
          onCancelTraining={() => { void cancelTraining(); }}
          armDelayMs={COMPLETE_LOCK_MS}
        />
      )}
      {confirmEnd && (
        <ConfirmDialog text="结束今天的训练？没做的动作会记为跳过。" okLabel="结束" onOk={endToday} onCancel={() => setConfirmEnd(false)} />
      )}
    </div>
  );
}
