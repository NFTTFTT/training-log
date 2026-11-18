import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../data/db';
import { getMeta, saveMeta, saveSession, startSession } from '../../data/repo';
import { daysBetween, localDate, monthDay, weekday } from '../../domain/dates';
import { goalText } from '../../domain/goals';
import { activeSession, backupDue, recentSessions } from '../../domain/history';
import { fmt } from '../../domain/num';
import { nextPlanId } from '../../domain/plans';
import { findReference } from '../../domain/prefill';
import { endSession } from '../../domain/sessionOps';
import { topSet } from '../../domain/setRules';
import type { Outcome, Plan, Session } from '../../domain/types';
import { navigate } from '../../router';
import { BandDots } from '../kit/BandDots';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { EquipIcon, Icon } from '../kit/Icons';
import { PageHeader } from '../kit/PageHeader';
import { useSaver } from '../kit/useSaver';
import { usePersistence } from '../Persistence';
import css from './home.module.css';

const TONE: Record<Outcome, string> = { ok: 'var(--ok)', rp: 'var(--rp)', miss: 'var(--miss)' };

export function ago(days: number): string {
  if (days <= 0) return '今天';
  if (days === 1) return '昨天';
  return `${days} 天前`;
}

function ExerciseRows({ plan, sessions }: { plan: Plan; sessions: Session[] }) {
  return (
    <div className={css.exlist}>
      {plan.exercises.map((t, i) => {
        const ref = findReference(sessions, t.name, { id: '', startedAt: Number.POSITIVE_INFINITY });
        const top = ref ? topSet(ref.entry) : null;
        return (
          <div key={i} className={css.exr} data-testid={`home-ex-${i}`}>
            <span className={`num ${css.k}`}>{i + 1}</span>
            <EquipIcon kind={t.equipment} size={19} />
            <span className={css.nm}>{t.name}<small>{[t.rest, t.note].filter(Boolean).join(' · ')}</small></span>
            <span className={`num ${css.sr}`}>{t.sets} × {t.reps}{t.atLeast ? '+' : ''}</span>
            {ref && top?.load ? (
              <>
                <span className={css.lw}>上次<span className="num">{fmt(top.load.total)}</span>{top.load.kind === 'band' && <BandDots bands={top.load.bands} />}</span>
                <span className={css.gtag}>{goalText(ref.entry.goal)}</span>
              </>
            ) : <span className={css.never}>还没练过</span>}
          </div>
        );
      })}
    </div>
  );
}

export function HomeScreen() {
  const save = useSaver();
  const plans = useLiveQuery(() => db.plans.toArray(), []);
  const sessions = useLiveQuery(() => db.sessions.toArray(), []);
  const meta = useLiveQuery(() => getMeta(db), []);
  const [chosen, setChosen] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [starting, setStarting] = useState(false);
  const persisted = usePersistence();

  if (!plans || !sessions || !meta) return <div className={css.screen} data-testid="screen-home" />;

  const now = Date.now();
  const today = localDate(now);
  const active = activeSession(sessions);
  const inRotation = meta.rotation.map(id => plans.find(p => p.id === id)).filter((p): p is Plan => !!p && !p.archived);
  const nextId = nextPlanId(meta.rotation, sessions);
  const shownId = active ? active.planId : chosen ?? nextId;
  const plan = plans.find(p => p.id === shownId) ?? inRotation[0];
  const latest = [...sessions].filter(s => s.status === 'ended').sort((a, b) => b.startedAt - a.startedAt)[0];
  const recent = recentSessions(sessions, 4);
  const due = backupDue(meta.lastExportAt, now);

  const start = async () => {
    if (active) { navigate({ name: 'train', sessionId: active.id }); return; }
    if (!plan || starting) return;
    setStarting(true);
    try {
      const s = await startSession(db, plan.id, Date.now());
      navigate({ name: 'train', sessionId: s.id });
    } catch (err) {
      console.error(err);
      save(Promise.reject(err));
      setStarting(false);
    }
  };

  return (
    <div className={css.screen} data-testid="screen-home">
      <PageHeader back={false} title={<>训练记录<small className={css.today}>{monthDay(today)} {weekday(today)}</small></>} />
      {persisted === false && !meta.persistNoticeShown && (
        <div className={css.notice} role="status">
          <span>浏览器可能会清掉数据，记得常备份</span>
          <button type="button" onClick={() => save(saveMeta(db, { persistNoticeShown: true }))}>知道了</button>
        </div>
      )}
      <div className={css.home}>
        <section className={`${css.card} ${css.todayCard}`}>
          {active && (
            <div className={css.cont}>
              <span>继续 {monthDay(active.date)} 没练完的{active.planName}（{active.entries.filter(e => e.status === 'finished').length}/{active.entries.length}）</span>
              <span className={css.grow} />
              <button type="button" className={css.endIt} onClick={() => setConfirmEnd(true)}>结束它</button>
            </div>
          )}
          <span className={css.tk}>{active ? '正在练' : '今天该练'}</span>
          {plan ? (
            <>
              <div className={css.tplan}>
                <span className={`num ${css.pbadge}`} data-testid="plan-badge">{plan.letter}</span>
                <span>
                  <span className={css.tname} data-testid="plan-name">{plan.name}</span>
                  <span className={css.tsub}>
                    {latest ? `上次练 ${latest.planLetter}：${monthDay(latest.date)} ${weekday(latest.date)}，${ago(daysBetween(latest.date, today))}` : '还没有训练记录'}
                  </span>
                </span>
              </div>
              <ExerciseRows plan={plan} sessions={sessions} />
            </>
          ) : <p className={css.tsub}>还没有正在用的计划，去“训练计划”里加一个。</p>}
          <div className={css.tact}>
            <button type="button" className={css.start} onClick={start} disabled={!plan || starting}>
              <Icon name="play" size={22} />{active ? '继续训练' : '开始训练'}
            </button>
            {!active && inRotation.filter(p => p.id !== plan?.id).map(p => (
              <button key={p.id} type="button" className={css.swap} onClick={() => setChosen(p.id)}>改练 {p.letter}</button>
            ))}
          </div>
        </section>
        <div className={css.hside}>
          <section className={`${css.card} ${css.recent}`}>
            <div className={css.rcH}>
              <span>最近练过</span>
              <button type="button" onClick={() => navigate({ name: 'history', exercise: null })}>全部<Icon name="right" size={16} /></button>
            </div>
            {recent.length === 0 && <p className={css.empty}>还没有训练记录</p>}
            {recent.map(({ session, strip }) => (
              <button key={session.id} type="button" className={css.rc} data-testid={`recent-${session.id}`} data-session={session.id}
                onClick={() => navigate({ name: 'train', sessionId: session.id })}>
                <span className={css.dt}>{monthDay(session.date)}<small>{weekday(session.date)}</small></span>
                <span className={`num ${css.pbadge} ${css.sm}`}>{session.planLetter}</span>
                <span className={css.rnm}>{session.planName}</span>
                <span className={css.stp}>
                  {strip.map((o, k) => <i key={k} data-strip={o} style={{ background: TONE[o] }} />)}
                </span>
              </button>
            ))}
          </section>
          <div className={css.tiles}>
            <button type="button" className={css.tile} onClick={() => navigate({ name: 'history', exercise: null })}>
              <Icon name="chart" size={26} />历史和图表<small>每个动作的重量变化</small>
            </button>
            <button type="button" className={css.tile} onClick={() => navigate({ name: 'plans' })}>
              <Icon name="list" size={26} />训练计划<small>动作、组数、次数</small>
            </button>
            <button type="button" className={css.tile} onClick={() => navigate({ name: 'equipment' })}>
              <Icon name="plate" size={26} />器械设置<small>重量片、杠铃、弹力绳、哑铃</small>
            </button>
            <button type="button" className={`${css.tile} ${due ? css.due : ''}`} data-testid="tile-backup" data-due={due}
              onClick={() => navigate({ name: 'backup' })}>
              <Icon name="backup" size={26} />备份和恢复
              <small>{meta.lastExportAt === null ? '还没备份过' : `上次备份：${monthDay(localDate(meta.lastExportAt))}，${ago(daysBetween(localDate(meta.lastExportAt), today))}`}</small>
            </button>
          </div>
        </div>
      </div>
      {confirmEnd && active && (
        <ConfirmDialog
          text="结束这次训练？没做的动作会记为跳过。" okLabel="结束"
          onCancel={() => setConfirmEnd(false)}
          onOk={() => { setConfirmEnd(false); save(saveSession(db, endSession(active))); }}
        />
      )}
    </div>
  );
}
