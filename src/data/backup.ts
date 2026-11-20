import { localDate } from '../domain/dates';
import { renameLegacyPainParts } from '../domain/legacy';
import type { AppMeta, Equipment, Plan, Session } from '../domain/types';
import type { TrainingDB } from './db';
import { getEquipment, getMeta } from './repo';

/** 数据版本：备份文件里写着它；以后改了数据结构就加一，并在 upgrade 里写怎么从旧版本升上来 */
export const SCHEMA_VERSION = 1;

export interface BackupFile {
  app: 'training-log'; schemaVersion: number; exportedAt: number;
  equipment: Equipment; plans: Plan[]; sessions: Session[]; meta: AppMeta;
}

export async function buildBackup(d: TrainingDB, now: number): Promise<{ filename: string; text: string }> {
  const data = await d.transaction('r', d.equipment, d.plans, d.sessions, d.meta, async (): Promise<BackupFile> => ({
    app: 'training-log',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now,
    equipment: await getEquipment(d),
    plans: await d.plans.toArray(),
    sessions: await d.sessions.orderBy('startedAt').toArray(),
    meta: await getMeta(d),
  }));
  return { filename: `训练记录备份-${localDate(now)}.json`, text: JSON.stringify(data) };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const arrOf = (x: unknown, ok: (v: unknown) => boolean) => Array.isArray(x) && x.every(ok);

/** 只查画面会用到的结构；查不过就当“读不出来”，不去恢复（恢复后画面打不开就麻烦了） */
function shapeOk(raw: Record<string, unknown>): boolean {
  const eq = raw.equipment;
  const eqOk = isObj(eq)
    && arrOf(eq.plates, p => isObj(p) && isStr(p.id) && isNum(p.weight) && isNum(p.count) && isStr(p.color) && isNum(p.thickness))
    && isObj(eq.bar) && isNum(eq.bar.weight) && isNum(eq.bar.maxThickness)
    && arrOf(eq.bands, b => isObj(b) && isStr(b.id) && isNum(b.weight) && isStr(b.color) && isStr(b.colorName))
    && isObj(eq.dumbbell) && arrOf(eq.dumbbell.dials, isNum) && typeof eq.dumbbell.allowMixed === 'boolean';
  const exOk = (e: unknown) => isObj(e) && isStr(e.name) && isStr(e.equipment) && isNum(e.reps);
  const plansOk = arrOf(raw.plans, p => isObj(p) && isStr(p.id) && isStr(p.letter) && isStr(p.name)
    && typeof p.archived === 'boolean' && arrOf(p.exercises, e => exOk(e) && isNum((e as Record<string, unknown>).sets)));
  const setOk = (s: unknown) => isObj(s) && isNum(s.reps) && Array.isArray(s.rpAfter) && isObj(s.flags)
    && Array.isArray(s.drops) && typeof s.done === 'boolean';
  const sessionsOk = arrOf(raw.sessions, s => isObj(s) && isStr(s.id) && isNum(s.startedAt) && isStr(s.date)
    && (s.status === 'active' || s.status === 'ended') && isNum(s.currentEntry)
    && arrOf(s.entries, e => exOk(e) && isNum((e as Record<string, unknown>).plannedSets) && arrOf((e as Record<string, unknown>).sets, setOk)));
  const meta = raw.meta;
  const metaOk = isObj(meta) && arrOf(meta.rotation, isStr) && (meta.lastExportAt === null || isNum(meta.lastExportAt));
  return eqOk && plansOk && sessionsOk && metaOk;
}

/** 旧版本导出的文件升级到现在的版本（现在只有第 1 版）。“下背”→“背部”不管版本号都转 */
function upgrade(data: BackupFile): BackupFile {
  return { ...data, schemaVersion: SCHEMA_VERSION, sessions: data.sessions.map(renameLegacyPainParts) };
}

export function parseBackup(text: string): { ok: true; data: BackupFile } | { ok: false; reason: 'unreadable' | 'not-ours' | 'newer' } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, reason: 'unreadable' }; }
  if (!isObj(raw) || raw.app !== 'training-log' || typeof raw.schemaVersion !== 'number') return { ok: false, reason: 'not-ours' };
  if (raw.schemaVersion > SCHEMA_VERSION) return { ok: false, reason: 'newer' };
  if (!shapeOk(raw)) return { ok: false, reason: 'unreadable' };
  return { ok: true, data: upgrade(raw as unknown as BackupFile) };
}

/** 整体替换：四张表一个读写事务，中途出错就全部不动 */
export async function restoreBackup(d: TrainingDB, data: BackupFile): Promise<void> {
  const file = upgrade(data);
  await d.transaction('rw', d.equipment, d.plans, d.sessions, d.meta, async () => {
    await Promise.all([d.equipment.clear(), d.plans.clear(), d.sessions.clear(), d.meta.clear()]);
    await d.equipment.put({ ...file.equipment, id: 'main' });
    await d.plans.bulkPut(file.plans);
    await d.sessions.bulkPut(file.sessions);
    await d.meta.put({ ...file.meta, id: 'main' });
  });
}
