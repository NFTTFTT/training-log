import Dexie, { type Table } from 'dexie';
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
  }
}

export function openDB(name?: string): TrainingDB {
  return new TrainingDB(name);
}

/** App 用的那个实例 */
export const db: TrainingDB = openDB();
