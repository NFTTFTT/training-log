import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../data/db';
import { setVariantStart } from '../../data/repo';
import { localDate, monthDay, weekday } from '../../domain/dates';
import { exerciseNames, historyPoints, variantFrom, type HistoryPoint } from '../../domain/history';
import { sameName } from '../../domain/names';
import { fmt, r2 } from '../../domain/num';
import { FEEL_LABELS } from '../../domain/seed';
import { segmentsText, setOutcome } from '../../domain/setRules';
import type { ExerciseEntry, Session } from '../../domain/types';
import { navigate } from '../../router';
import { FaceIcon } from '../kit/FaceIcon';
import { EquipIcon } from '../kit/Icons';
import { MiniSquares } from '../kit/MiniSquares';
import { PageHeader } from '../kit/PageHeader';
import { Seg } from '../kit/Seg';
import { useElementWidth } from '../kit/useElementWidth';
import { useSaver } from '../kit/useSaver';
import { LineChart } from './LineChart';
import { Sparkline } from './Sparkline';
import css from './history.module.css';

type Range = 'm1' | 'm3' | 'all';
type Group = ReturnType<typeof exerciseNames>[number];

/** 这个名字最近一次的记录（用来知道器械和是不是辅助减重） */
function latestEntry(sessions: Session[], name: string): ExerciseEntry | null {
  let best: { at: number; e: ExerciseEntry } | null = null;
  for (const s of sessions) {
    const e = s.entries.find(x => sameName(x.name, name));
    if (e && (!best || s.startedAt > best.at)) best = { at: s.startedAt, e };
  }
  return best?.e ?? null;
}

function Detail({ point }: { point: HistoryPoint }) {
  return (
    <span className={css.sel}>
      <b className="num">{monthDay(point.date)}</b>{' '}
      {point.sets.map(s => segmentsText(s.reps, s.rpAfter)).join(' / ')} 次
      {point.feel !== null && <> · 感觉{FEEL_LABELS[point.feel]}</>}
    </span>
  );
}

export function HistoryScreen({ exercise }: { exercise: string | null }) {
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.toArray(), []);
  const [range, setRange] = useState<Range>('m3');
  const [picked, setPicked] = useState<{ key: string; index: number } | null>(null);
  const [showArchived, setShowArchived] = useState<boolean | null>(null);
  const [chartRef, chartWidth] = useElementWidth<HTMLDivElement>(600);
  const save = useSaver();

  if (!plans || !sessions) return <div className={css.screen} data-testid="screen-history" />;

  const today = localDate(Date.now());
  const groups = exerciseNames(plans, sessions);
  const visible = groups.filter(g => !g.archived);
  const hidden = groups.filter(g => g.archived);
  const withRecords = (name: string) => historyPoints(sessions, name, 'all', today);
  const firstWithRecords = [...visible, ...hidden].flatMap(g => g.names).find(n => withRecords(n).length > 0) ?? null;
  const name = exercise ?? firstWithRecords;
  const onlyHidden = name !== null && !visible.some(g => g.names.some(n => sameName(n, name)));
  // 正在看的动作只在留档里时自动展开，并且记住：之后点回正在用的动作也不自己收起
  if (showArchived === null && onlyHidden) setShowArchived(true);
  const expanded = showArchived ?? onlyHidden;
  const points = name ? historyPoints(sessions, name, range, today) : [];
  const key = `${name}|${range}|${points.length}`;
  const selected = picked && picked.key === key ? picked.index : points.length - 1;
  const select = (i: number) => setPicked({ key, index: i });
  const entry = name ? latestEntry(sessions, name) : null;
  const assist = entry?.equipment === 'band' && entry.bandUse === 'assist';
  const sel = points[selected];
  const targetOf = (p: HistoryPoint) => {
    const s = sessions.find(x => x.id === p.sessionId);
    return s?.entries.find(e => name !== null && sameName(e.name, name))?.reps ?? 0;
  };
  // 统计只算最后一条“换练法”分界线之后的
  const from = variantFrom(points);
  const gain = points.length - from > 1 ? r2(points[points.length - 1].total - points[from].total) : 0;
  const firstEver = name ? withRecords(name)[0] : undefined;
  const canMark = !!sel && !!firstEver && sel.sessionId !== firstEver.sessionId;

  const renderGroup = (g: Group) => (
    <div key={g.planLetter + g.planName + g.archived}>
      <div className={css.hg}>{g.planLetter ? `${g.planLetter} · ${g.planName}` : g.planName}{g.archived && g.planLetter ? '（留档）' : ''}</div>
      {g.names.map(n => {
        const all = withRecords(n);
        const cur = all.slice(variantFrom(all));
        const e = latestEntry(sessions, n);
        const kind = e?.equipment ?? plans.flatMap(p => p.exercises).find(x => sameName(x.name, n))?.equipment ?? 'barbell';
        if (!all.length) {
          return (
            <div key={n} className={`${css.hx} ${css.none}`} data-testid={`hx-${n}`}>
              <EquipIcon kind={kind} size={18} /><span className={css.nm}>{n}</span><small>还没有记录</small>
            </div>
          );
        }
        return (
          <button key={n} type="button" className={`${css.hx} ${name && sameName(n, name) ? css.on : ''}`} data-testid={`hx-${n}`}
            onClick={() => navigate({ name: 'history', exercise: n })}>
            <EquipIcon kind={kind} size={18} />
            <span className={css.nm}>{n}</span>
            <Sparkline values={cur.map(p => p.total)} last={cur[cur.length - 1].outcome} />
            <span className={`num ${css.lw}`}>{fmt(all[all.length - 1].total)}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={css.screen} data-testid="screen-history">
      <PageHeader title="历史和图表" right={
        <Seg options={[{ value: 'm1', label: '最近 1 个月' }, { value: 'm3', label: '最近 3 个月' }, { value: 'all', label: '全部' }]} value={range} onChange={setRange} />
      } />
      <div className={css.hist}>
        <nav className={css.hl} aria-label="动作">
          {visible.map(renderGroup)}
          {hidden.length > 0 && (
            <button type="button" className={css.more} aria-expanded={expanded} onClick={() => setShowArchived(!expanded)}>
              {expanded ? '收起留档计划 ▴' : '显示留档计划 ▾'}
            </button>
          )}
          {expanded && hidden.map(renderGroup)}
        </nav>
        <div className={css.hr}>
          {!name ? (
            <div className={`${css.card} ${css.empty}`}>还没有训练记录。练完一次以后，这里会画出每个动作的重量变化。</div>
          ) : (
            <>
              <section className={`${css.card} ${css.chartc}`}>
                <div className={css.chH}>
                  <h2 className={css.t}>{name}</h2>
                  <span className={css.s}>{entry?.equipment === 'dumbbell' ? '单只哑铃的重量（磅）' : entry?.equipment === 'band' ? '总拉力（磅）' : '总重（磅，含杆）'}</span>
                  {assist && <span className={css.assist}>辅助减重：数越小越难</span>}
                </div>
                <div className={css.chStats}>
                  <span>最近一次 <b className="num" data-testid="stat-last">{points.length ? fmt(points[points.length - 1].total) : '—'}</b></span>
                  <span>这段时间涨了 <b className="num" data-testid="stat-gain">{gain > 0 ? '+' : gain < 0 ? '−' : ''}{fmt(Math.abs(gain))}</b>磅</span>
                  <span>练了 <b className="num" data-testid="stat-count">{points.length - from}</b>次</span>
                </div>
                <div ref={chartRef} className={css.chartBox}>
                  <LineChart points={points} selected={selected} onSelect={select} width={Math.max(300, chartWidth)} height={210} />
                </div>
                <div className={css.chFoot}>
                  {sel ? <Detail point={sel} /> : <span className={css.sel}>这段时间没有记录</span>}
                  <span className={css.lg2}>
                    <span><i className={css.dotOk} />顺利</span><span><i className={css.dotRp} />接力</span><span><i className={css.dotMiss} />没做满</span>
                    {from > 0 && <span><i className={css.dotOld} />旧练法</span>}
                  </span>
                  {canMark && name && (
                    <button type="button" className={css.openbtn} onClick={() => save(setVariantStart(db, sel.sessionId, name, !sel.variantStart))}>
                      {sel.variantStart ? '去掉分界线' : '从这次起换了练法'}
                    </button>
                  )}
                  <button type="button" className={css.openbtn} disabled={!sel} onClick={() => sel && navigate({ name: 'train', sessionId: sel.sessionId })}>打开这次记录</button>
                </div>
              </section>
              <section className={`${css.card} ${css.tbl}`} role="listbox" aria-label="每一次的记录">
                {points.map((p, i) => {
                  const prev = points[i - 1];
                  const d = prev ? r2(p.total - prev.total) : 0;
                  return (
                    <div key={p.sessionId} role="option" aria-selected={i === selected} data-old={i < from}
                      className={`${css.tr} ${i === selected ? css.on : ''} ${i < from ? css.old : ''}`} onClick={() => select(i)}>
                      <span className={css.dt}>{monthDay(p.date)}<small>{weekday(p.date)}</small></span>
                      <span className={css.w}><span className="num">{fmt(p.total)}</span>{i > 0 && p.variantStart
                        ? <span className={css.vtag}>换练法</span>
                        : d !== 0 && <span className={css.up}>{d > 0 ? '+' : '−'}{fmt(Math.abs(d))}</span>}</span>
                      <span className={css.sets}>
                        {p.sets.map((s, k) => <MiniSquares key={k} reps={s.reps} rpAfter={s.rpAfter} tone={setOutcome(s, targetOf(p))} size="xs" />)}
                      </span>
                      {p.feel !== null && <span className={css.fc}><FaceIcon feel={p.feel} size={20} /></span>}
                    </div>
                  );
                })}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
