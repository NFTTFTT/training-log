import { normalizeName, sameName } from '../domain/names';
import { findReference, prefillSets } from '../domain/prefill';
import { DEFAULT_EQUIPMENT, DEFAULT_META, DEFAULT_PLANS } from '../domain/seed';
import { createSession, goToEntry, openEntry } from '../domain/sessionOps';
import type { AppMeta, Equipment, Plan, Session, SetRecord } from '../domain/types';
import type { TrainingDB } from './db';

const clone = <T>(x: T): T => structuredClone(x);

/** 第一次运行写入预置数据；再调用不重复写，也不覆盖改过的 */
export async function ensureSeeded(d: TrainingDB): Promise<void> {
  await d.transaction('rw', d.equipment, d.plans, d.meta, async () => {
    if (!(await d.equipment.get('main'))) await d.equipment.put({ id: 'main', ...clone(DEFAULT_EQUIPMENT) });
    if ((await d.plans.count()) === 0) await d.plans.bulkPut(clone(DEFAULT_PLANS));
    if (!(await d.meta.get('main'))) await d.meta.put({ id: 'main', ...clone(DEFAULT_META) });
  });
}

export async function getEquipment(d: TrainingDB): Promise<Equipment> {
  const row = await d.equipment.get('main');
  if (!row) return clone(DEFAULT_EQUIPMENT);
  const { id: _id, ...eq } = row;
  return eq;
}

export async function saveEquipment(d: TrainingDB, eq: Equipment): Promise<void> {
  await d.equipment.put({ ...eq, id: 'main' });
}

export async function getMeta(d: TrainingDB): Promise<AppMeta> {
  const row = await d.meta.get('main');
  if (!row) return clone(DEFAULT_META);
  const { id: _id, ...meta } = row;
  return meta;
}

export async function saveMeta(d: TrainingDB, patch: Partial<AppMeta>): Promise<void> {
  await d.transaction('rw', d.meta, async () => {
    const cur = (await d.meta.get('main')) ?? { id: 'main' as const, ...clone(DEFAULT_META) };
    await d.meta.put({ ...cur, ...patch, id: 'main' });
  });
}

export async function savePlan(d: TrainingDB, plan: Plan): Promise<void> {
  await d.plans.put(plan);
}

export async function saveSession(d: TrainingDB, s: Session): Promise<void> {
  await d.sessions.put(s);
}

/** 取消训练：把这一次整个删掉 */
export async function deleteSession(d: TrainingDB, id: string): Promise<void> {
  await d.sessions.delete(id);
}

export async function startSession(d: TrainingDB, planId: string, now: number): Promise<Session> {
  const plan = await d.plans.get(planId);
  if (!plan) throw new Error('找不到这个计划：' + planId);
  const s = createSession(plan, now);
  await d.sessions.put(s);
  return s;
}

/** 只读：按“上次”和现在的器械算出第 e 个动作的预填（训练画面拿去用在自己手上最新的那份记录上） */
export async function computePrefill(d: TrainingDB, s: Session, e: number): Promise<SetRecord[]> {
  const entry = s.entries[e];
  if (!entry) return [];
  const earlier = await d.sessions.where('startedAt').below(s.startedAt).toArray();
  const ref = findReference(earlier, entry.name, s);
  const eq = await getEquipment(d);
  return prefillSets({ sets: entry.plannedSets, reps: entry.reps }, ref ? ref.entry : null, eq);
}

/** 切到第 e 个动作；还没开始的动作在这时按“上次”预填（之后就固定） */
export async function openEntryWithPrefill(d: TrainingDB, sessionId: string, e: number): Promise<Session> {
  return d.transaction('rw', d.sessions, d.equipment, async () => {
    const s = await d.sessions.get(sessionId);
    if (!s) throw new Error('找不到这次训练：' + sessionId);
    const entry = s.entries[e];
    if (!entry) return s;
    let next = s;
    if (entry.status === 'pending' && s.status === 'active') {
      next = openEntry(next, e, await computePrefill(d, s, e));
    }
    next = goToEntry(next, e);
    if (next !== s) await d.sessions.put(next);
    return next;
  });
}

/** 所有计划和所有训练记录里同名的一起改，一个事务 */
export async function renameExercise(d: TrainingDB, oldName: string, newName: string): Promise<void> {
  const name = normalizeName(newName);
  await d.transaction('rw', d.plans, d.sessions, async () => {
    const plans = await d.plans.toArray();
    for (const p of plans) {
      if (!p.exercises.some(x => sameName(x.name, oldName))) continue;
      await d.plans.put({ ...p, exercises: p.exercises.map(x => (sameName(x.name, oldName) ? { ...x, name } : x)) });
    }
    const sessions = await d.sessions.toArray();
    for (const s of sessions) {
      if (!s.entries.some(x => sameName(x.name, oldName))) continue;
      await d.sessions.put({ ...s, entries: s.entries.map(x => (sameName(x.name, oldName) ? { ...x, name } : x)) });
    }
  });
}

/** 打上或去掉“从这次起换了练法”：只改这次训练里这个名字的动作 */
export async function setVariantStart(d: TrainingDB, sessionId: string, name: string, on: boolean): Promise<void> {
  await d.transaction('rw', d.sessions, async () => {
    const s = await d.sessions.get(sessionId);
    if (!s) return;
    await d.sessions.put({ ...s, entries: s.entries.map(e => (sameName(e.name, name) ? { ...e, variantStart: on } : e)) });
  });
}
