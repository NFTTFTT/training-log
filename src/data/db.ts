import Dexie, { type Table } from 'dexie';
import { renameLegacyPainParts } from '../domain/legacy';
import type { AppMeta, Equipment, Plan, Session } from '../domain/types';

export type EquipmentRow = { id: 'main' } & Equipment;
export type MetaRow = { id: 'main' } & AppMeta;

export class TrainingDB extends Dexie {
  declare equipment: Table<EquipmentRow, 'main'>;
  declare plans: Table<Plan, string>;
  declare sessions: Table<Session, string>;
  declare meta: Table<MetaRow, 'main'>;

  constructor(name = 'training-log') {
    super(name);
    this.version(1).stores({
      equipment: 'id',
      plans: 'id, archived',
      sessions: 'id, startedAt, status',
      meta: 'id',
    });
    // 第 2 版：表不变；把旧记录里的“下背”改成“背部”
    this.version(2).stores({
      equipment: 'id',
      plans: 'id, archived',
      sessions: 'id, startedAt, status',
      meta: 'id',
    }).upgrade(tx => tx.table<Session, string>('sessions').toCollection().modify((s, ref) => {
      ref.value = renameLegacyPainParts(s);
    }));
  }
}

export function openDB(name?: string): TrainingDB {
  return new TrainingDB(name);
}

/** App 用的那个实例 */
export const db: TrainingDB = openDB();
