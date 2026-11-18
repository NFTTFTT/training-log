import { useEffect, useRef } from 'react';
import { fmt, r2 } from '../../domain/num';
import { PAIN_PARTS } from '../../domain/seed';
import { segments, setOutcome } from '../../domain/setRules';
import type { DropRecord, Equipment, ExerciseEntry, PainPart, SetRecord } from '../../domain/types';
import { Icon } from '../kit/Icons';
import { useElementWidth } from '../kit/useElementWidth';
import { DropRow } from './DropRow';
import { RepSquares, SQ_HEIGHT, SQ_TOP } from './RepSquares';
import css from './training.module.css';

/** 读数：8‖4‖3 = 15 次（差 3） */
export function Readout({ reps, rpAfter, target }: { reps: number; rpAfter: number[]; target: number }) {
  const segs = segments(reps, rpAfter);
  const tail = reps > target ? `（超目标 ${reps - target}）` : reps < target ? `（差 ${target - reps}）` : '';
  return (
    <span className={css.ro} data-testid="readout">
      {segs.length > 1 && <><span className={`num ${css.sg}`}>{segs.join('‖')}</span><span className={css.u}> = </span></>}
      <span className={`num ${css.tot}`}>{reps}</span>
      <span className={css.u}> 次{tail && <em>{tail}</em>}</span>
    </span>
  );
}

export function hasLoad(set: SetRecord): boolean {
  return !!set.load && !(set.load.kind === 'band' && set.load.bands.length === 0);
}

export interface CurrentSetProps {
  entry: ExerciseEntry; index: number; last: SetRecord | null; eq: Equipment; panelOpen: boolean;
  onOpenPanel: () => void; onReps: (n: number) => void; onToggleRp: (after: number) => void;
  onFlag: (f: 'failure' | 'cheat' | 'pain') => void; onPainPart: (p: PainPart | null) => void;
  onAddDrop: () => void; onUpdateDrop: (d: number, drop: DropRecord) => void; onRemoveDrop: (d: number) => void;
  onComplete: () => void; onRemoveSet: () => void;
  onUndo?: () => void;            // 只在改一组已经做完的组时有：明确地改成“没做”
}

/** 正在做的那组：展开成大的一行 */
export function CurrentSet(p: CurrentSetProps) {
  const { entry, index, last, eq } = p;
  const set = entry.sets[index];
  const [midRef, midWidth] = useElementWidth<HTMLDivElement>(836);
  const rootRef = useRef<HTMLDivElement>(null);
  // 换组、或者改重量面板升起来让账本变矮时，把这一组滚回看得见的地方
  useEffect(() => { rootRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [index, p.panelOpen]);
  const ready = hasLoad(set);
  const editingDone = set.done;
  const lastDone = last && last.done && last.load ? last : null;
  const diff = lastDone && set.load ? r2(set.load.total - lastDone.load!.total) : null;
  const squaresWidth = Math.max(300, midWidth - 50);
  return (
    <div className={css.cur} ref={rootRef} data-testid="current-set">
      <div className={css.ctop}>
        <span className={css.cno}><span className="num">{index + 1}</span><small>共 {entry.sets.length} 组</small></span>
        <button type="button" className={`${css.wbtn} ${p.panelOpen ? css.on : ''}`} onClick={p.onOpenPanel} data-testid="weight-button">
          {set.load
            ? <><span className="num">{fmt(set.load.total)}</span><span className={css.u}>磅</span></>
            : <span className={css.pick}>选重量</span>}
          <span className={css.e}><Icon name={p.panelOpen ? 'up' : 'edit'} size={16} />{p.panelOpen ? '收起' : '改'}</span>
        </button>
        {diff !== null && (
          <span className={css.dlt}>{diff === 0 ? '和上次一样重' : <>比上次 <b>{diff > 0 ? '+' : '−'}{fmt(Math.abs(diff))} 磅</b></>}</span>
        )}
        <span className={css.sp} />
        <Readout reps={set.reps} rpAfter={set.rpAfter} target={entry.reps} />
      </div>
      {set.note && <div className={css.noteLine}>{set.note}</div>}
      <div className={css.cmid} ref={midRef}>
        <div className={css.lbl} style={{ height: SQ_TOP + SQ_HEIGHT }}>
          {lastDone && <span style={{ top: -5 }}>上次</span>}
          <span style={{ top: SQ_TOP + SQ_HEIGHT / 2 - 9 }}>这次</span>
        </div>
        <RepSquares
          reps={set.reps} target={entry.reps} rpAfter={set.rpAfter} width={squaresWidth}
          last={lastDone ? { reps: lastDone.reps, rpAfter: lastDone.rpAfter, tone: setOutcome(lastDone, entry.reps) } : null}
          onReps={p.onReps} onToggleRp={p.onToggleRp}
        />
      </div>
      <div className={css.hint}>点格子 = 做到第几次；点格子下面的小圆点 = 在那里 RP，再点一下取消</div>
      {set.drops.map((d, j) => (
        <DropRow key={j} drop={d} index={j} eq={eq} onChange={drop => p.onUpdateDrop(j, drop)} onRemove={() => p.onRemoveDrop(j)} />
      ))}
      <div className={css.cact}>
        <button type="button" className={`${css.chip} ${set.flags.failure ? css.on : ''}`} aria-pressed={set.flags.failure} onClick={() => p.onFlag('failure')}>力竭</button>
        <button type="button" className={`${css.chip} ${set.flags.cheat ? css.on : ''}`} aria-pressed={set.flags.cheat} onClick={() => p.onFlag('cheat')}>借力</button>
        <button type="button" className={`${css.chip} ${css.pain} ${set.flags.pain ? css.on : ''}`} aria-pressed={set.flags.pain} onClick={() => p.onFlag('pain')}>不适</button>
        {set.flags.pain && PAIN_PARTS.map(part => (
          <button key={part} type="button" className={`${css.part} ${set.flags.painPart === part ? css.on : ''}`} aria-pressed={set.flags.painPart === part}
            onClick={() => p.onPainPart(set.flags.painPart === part ? null : part)}>{part}</button>
        ))}
        {set.drops.length < 2 && ready && (
          <button type="button" className={css.chip} onClick={p.onAddDrop}><Icon name="drop" size={18} />加递减组</button>
        )}
        {editingDone && p.onUndo && (
          <button type="button" className={css.chip} onClick={p.onUndo}>改成没做</button>
        )}
        {set.added && !set.done && (
          <button type="button" className={css.chip} onClick={p.onRemoveSet}><Icon name="trash" size={18} />删掉这一组</button>
        )}
        <span className={css.sp} />
        {!ready && !editingDone && <span className={css.needLoad}>先选重量</span>}
        <button type="button" className={css.go} disabled={!ready && !editingDone} onClick={p.onComplete}>
          <Icon name="check" size={24} />{editingDone ? '改好了' : `完成第 ${index + 1} 组`}
        </button>
      </div>
    </div>
  );
}
