import { useRef, useState } from 'react';
import { defaultGoalTarget, previewNext } from '../../domain/goals';
import { loadsEqual } from '../../domain/load';
import { fmt } from '../../domain/num';
import { FEEL_LABELS, GOAL_ORDER } from '../../domain/seed';
import { defaultStartSet } from '../../domain/sessionOps';
import type { Equipment, ExerciseEntry, Feel, Goal, GoalType, Load } from '../../domain/types';
import { BandDots } from '../kit/BandDots';
import { FaceIcon } from '../kit/FaceIcon';
import { Icon } from '../kit/Icons';
import { GoalTargetPicker } from './GoalTargetPicker';
import css from './finish.module.css';

const KIND = { barbell: '杠铃', dumbbell: '哑铃', band: '弹力绳' } as const;
const VERB = { barbell: '加到', dumbbell: '拨到', band: '换成' } as const;

function PreviewCell({ load }: { load: Load | null }) {
  if (!load) return <span className="num">—</span>;
  if (load.kind === 'band') return <><BandDots bands={load.bands} /><span className="num">{fmt(load.total)}</span></>;
  if (load.kind === 'dumbbell') {
    return <><span className="num">{fmt(load.total)}</span>{load.left !== load.right && <small>{fmt(load.left)}|{fmt(load.right)}</small>}</>;
  }
  return <span className="num">{fmt(load.total)}</span>;
}

/** 练完一个动作：感觉和下次目标 */
export function FinishPanel({ entry, lastFeel, eq, initialGoal, initialFeel, onBack, onSave, armDelayMs = 0 }: {
  entry: ExerciseEntry; lastFeel: Feel | null; eq: Equipment; initialGoal: Goal | null; initialFeel: Feel | null;
  onBack: () => void; onSave: (feel: Feel | null, goal: Goal) => void;
  armDelayMs?: number;   // 面板刚升起来的这段时间里不响应点击（防止“完成”连点的第二下落在面板上）
}) {
  const shownAt = useRef(Date.now());
  const armed = () => {
    const dt = Date.now() - shownAt.current;
    return dt < 0 || dt >= armDelayMs;
  };
  const guard = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => { if (armed()) fn(...a); };
  const fallbackTarget = defaultGoalTarget(entry, eq);
  const [feel, setFeel] = useState<Feel | null>(initialFeel);
  const [type, setType] = useState<GoalType>(initialGoal?.type ?? 'keep');
  const [startSet, setStartSet] = useState<number>(initialGoal?.startSet ?? defaultStartSet(entry.plannedSets));
  const [target, setTarget] = useState<Load | null>(initialGoal?.target ?? fallbackTarget);
  const canRaise = target !== null;
  const goal: Goal = (type === 'mid' || type === 'all') && target
    ? { type, startSet: type === 'mid' ? startSet : null, target }
    : { type: type === 'smooth' ? 'smooth' : 'keep', startSet: null, target: null };
  const preview = previewNext(entry, goal, eq);
  const doneCount = entry.sets.filter(s => s.done).length;
  const maxStart = Math.max(2, entry.plannedSets);
  const same = entry.equipment === 'band' ? '弹力绳' : '重量';
  return (
    <section className={css.finp} data-testid="finish-panel" aria-label="练完这个动作">
      <div className={css.fpH}>
        <span className={css.t}>练完了：{entry.name}</span>
        <span className={css.s}>{KIND[entry.equipment]} · 做了 {doneCount} 组{lastFeel !== null ? ` · 上次感觉${FEEL_LABELS[lastFeel]}` : ''}</span>
        <span className={css.sp} />
        <button type="button" className={css.ghostbtn} onClick={guard(onBack)}>返回改记录</button>
        <button type="button" className={css.go} onClick={guard(() => onSave(feel, goal))}><Icon name="check" size={22} />保存，下一个动作</button>
      </div>
      <div className={css.fpRow}>
        <span className={css.fpK}>感觉</span>
        <div className={css.faces} role="group" aria-label="感觉">
          {FEEL_LABELS.map((label, i) => (
            <button key={label} type="button" className={`${css.face} ${feel === i ? css.on : ''}`} aria-pressed={feel === i}
              onClick={guard(() => setFeel(feel === i ? null : (i as Feel)))}>
              <FaceIcon feel={i as Feel} size={28} />{label}
            </button>
          ))}
        </div>
      </div>
      <div className={css.fpRow}>
        <span className={css.fpK}>下次</span>
        <div className={css.goals} role="group" aria-label="下次的目标">
          {GOAL_ORDER.map(g => (
            <button key={g.type} type="button" className={`${css.gl} ${type === g.type ? css.on : ''}`} aria-pressed={type === g.type}
              disabled={(g.type === 'mid' || g.type === 'all') && !canRaise}
              onClick={guard(() => { setType(g.type); if (!target && fallbackTarget) setTarget(fallbackTarget); })}>
              {g.label}
            </button>
          ))}
        </div>
      </div>
      <div className={css.fpRow}>
        <span className={css.fpK} />
        <div className={css.gsub}>
          {(type === 'mid' || type === 'all') && target ? (
            <>
              <div className={css.gline}>
                {type === 'mid' ? (
                  <>
                    <span className={css.lab}>从第</span>
                    <span className={css.starts} role="group" aria-label="从第几组起">
                      {Array.from({ length: maxStart - 1 }, (_, k) => k + 2).map(n => (
                        <button key={n} type="button" aria-label={`第 ${n} 组起`} aria-pressed={startSet === n}
                          className={`num ${css.sc} ${startSet === n ? css.on : ''}`} onClick={guard(() => setStartSet(n))}>{n}</button>
                      ))}
                    </span>
                    <span className={css.lab}>组起，{VERB[entry.equipment]}</span>
                  </>
                ) : <span className={css.lab}>每组都{VERB[entry.equipment]}</span>}
              </div>
              <GoalTargetPicker entry={entry} target={target} eq={eq} onTarget={guard(setTarget)} />
            </>
          ) : (
            <div className={css.gline}>
              <span className={css.lab}>
                {!canRaise ? '这次一组都没做完，下次按“保持不变”预填'
                  : type === 'smooth' ? `${same}不变，下次争取每组都一口气做满，不用 RP` : `${same}和次数都和这次一样`}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className={css.fpRow}>
        <span className={css.fpK}>预填</span>
        <div className={css.pv}>
          {preview.map((l, i) => {
            const changed = !loadsEqual(l, entry.sets[i]?.load ?? null);
            return (
              <span key={i} className={`${css.c} ${changed ? css.chg : ''}`} data-testid={`preview-${i}`} data-total={l ? fmt(l.total) : ''} data-changed={changed}>
                第 {i + 1} 组 <PreviewCell load={l} />
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
