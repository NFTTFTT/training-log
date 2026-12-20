export type EquipmentKind = 'barbell' | 'dumbbell' | 'band';
export type BandUse = 'solo' | 'assist';
export type PainPart = '肩' | '肘' | '腕' | '背部' | '膝';
export type Feel = 0 | 1 | 2 | 3;                 // 轻松 正好 吃力 力竭
export type GoalType = 'keep' | 'smooth' | 'mid' | 'all';
export type Outcome = 'ok' | 'rp' | 'miss';
export type Thickness = 1 | 1.5 | 2 | 3;

export interface PlateType { id: string; weight: number; count: number; color: string; thickness: Thickness }
export interface Band { id: string; weight: number; color: string; colorName: string }
export interface Equipment {
  plates: PlateType[];
  bar: { weight: number; maxThickness: number };
  bands: Band[];
  dumbbell: { dials: number[]; allowMixed: boolean };
}
export interface BandRef { id: string; weight: number; color: string }
export type Load =
  | { kind: 'barbell'; perSide: number[]; barWeight: number; total: number }  // perSide 从重到轻排
  | { kind: 'dumbbell'; left: number; right: number; total: number }          // total = 单只重量
  | { kind: 'band'; bands: BandRef[]; total: number };
export interface DropRecord { load: Load; reps: number }
export interface SetFlags { failure: boolean; cheat: boolean; pain: boolean; painPart: PainPart | null }
export interface SetRecord {
  load: Load | null;        // 只有从没练过、还没选重量时为 null
  reps: number;             // 没做时 = 目标次数；做完后 = 实际次数
  rpAfter: number[];        // 升序，每个在 1..reps-1
  flags: SetFlags;
  drops: DropRecord[];      // 最多 2 个
  done: boolean;
  added: boolean;           // 训练中临时加的组
  note: string | null;      // 预填提示
}
export interface Goal { type: GoalType; startSet: number | null; target: Load | null }
export interface ExerciseTemplate {
  name: string; equipment: EquipmentKind; bandUse: BandUse;
  sets: number; reps: number; atLeast: boolean; rest: string; note: string;
}
/** 和计划里的模板一样，但 sets 换成每组的记录；计划定的组数存在 plannedSets */
export interface ExerciseEntry extends Omit<ExerciseTemplate, 'sets'> {
  plannedSets: number;
  status: 'pending' | 'active' | 'finished' | 'skipped';
  sets: SetRecord[]; feel: Feel | null; goal: Goal | null;
  /** 从这次起换了练法（历史图里之前的点变灰）；老记录没有这个字段 */
  variantStart?: boolean;
}
export interface Session {
  id: string; planId: string; planLetter: string; planName: string;
  date: string; startedAt: number; status: 'active' | 'ended';
  currentEntry: number; entries: ExerciseEntry[];
}
export interface Plan { id: string; letter: string; name: string; archived: boolean; archivedAt: number | null; exercises: ExerciseTemplate[] }
export interface AppMeta { rotation: string[]; lastExportAt: number | null; persistNoticeShown: boolean }
