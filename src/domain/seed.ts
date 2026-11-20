import type { AppMeta, Equipment, ExerciseTemplate, GoalType, PainPart, Plan } from './types';

export const PLATE_COLORS: { name: string; color: string }[] = [
  { name: '黑', color: '#23272B' },
  { name: '灰绿', color: '#6E8475' },
  { name: '深灰', color: '#59616A' },
  { name: '银灰', color: '#A8B0B6' },
  { name: '红', color: '#C8443A' },
  { name: '蓝', color: '#2F64C8' },
  { name: '黄', color: '#E0B12C' },
  { name: '绿', color: '#2E8A57' },
];

export const BAND_COLORS: { name: string; color: string }[] = [
  { name: '黄', color: '#F2C230' },
  { name: '红', color: '#D8342C' },
  { name: '蓝', color: '#2F6FD6' },
  { name: '深绿', color: '#1F6B45' },
  { name: '黑', color: '#23272B' },
  { name: '紫', color: '#7B4FD0' },
  { name: '橙', color: '#E8792B' },
  { name: '灰', color: '#8C969D' },
];

export const DEFAULT_EQUIPMENT: Equipment = {
  plates: [
    { id: 'p5', weight: 5, count: 4, color: '#23272B', thickness: 1 },
    { id: 'p4.5', weight: 4.5, count: 8, color: '#23272B', thickness: 1 },
    { id: 'p3.5', weight: 3.5, count: 4, color: '#23272B', thickness: 1 },
    { id: 'p2.5', weight: 2.5, count: 8, color: '#23272B', thickness: 1 },
  ],
  bar: { weight: 13.5, maxThickness: 7 },
  bands: [
    { id: 'b10', weight: 10, color: '#F2C230', colorName: '黄' },
    { id: 'b20', weight: 20, color: '#D8342C', colorName: '红' },
    { id: 'b30', weight: 30, color: '#2F6FD6', colorName: '蓝' },
    { id: 'b40', weight: 40, color: '#1F6B45', colorName: '深绿' },
    { id: 'b50', weight: 50, color: '#23272B', colorName: '黑' },
  ],
  dumbbell: { dials: [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40, 45, 50, 52.5], allowMixed: true },
};

const ex = (
  name: string, equipment: ExerciseTemplate['equipment'], sets: number, reps: number,
  atLeast: boolean, rest: string, note = '',
): ExerciseTemplate => ({ name, equipment, bandUse: 'solo', sets, reps, atLeast, rest, note });

export const DEFAULT_PLANS: Plan[] = [
  {
    id: 'plan-a', letter: 'A', name: '上肢日', archived: false, archivedAt: null,
    exercises: [
      ex('平板卧推', 'dumbbell', 4, 8, false, '1~2 分钟'),
      ex('俯身杠铃划船', 'barbell', 6, 15, false, '1~2 分钟'),
      ex('上斜卧推', 'dumbbell', 4, 8, false, '1~2 分钟'),
      ex('胸部支撑哑铃划船', 'dumbbell', 6, 15, false, '1~2 分钟'),
      ex('弹力带直臂下压', 'band', 6, 15, true, '30 秒', '每组彻底力竭'),
      ex('单臂哑铃划船', 'dumbbell', 3, 12, false, '45~60 秒', '每组力竭'),
    ],
  },
  {
    id: 'plan-b', letter: 'B', name: '下肢+肩臂', archived: false, archivedAt: null,
    exercises: [
      ex('双哑铃前架深蹲', 'dumbbell', 4, 8, false, '1~2 分钟', '最后一组力竭'),
      ex('罗马尼亚硬拉', 'barbell', 6, 12, false, '1~2 分钟', '最后一组力竭'),
      ex('侧平举', 'dumbbell', 4, 15, true, '30~45 秒', '每组力竭'),
      ex('弹力带面拉', 'band', 6, 20, false, '30 秒', '每组力竭。20+就加重'),
      ex('杠铃弯举', 'barbell', 6, 12, false, '45~60 秒', '每组力竭'),
      ex('锤式弯举', 'dumbbell', 6, 12, false, '45~60 秒', '每组力竭'),
    ],
  },
];

export const DEFAULT_META: AppMeta = { rotation: ['plan-a', 'plan-b'], lastExportAt: null, persistNoticeShown: false };

export const REST_OPTIONS: string[] = ['30 秒', '30~45 秒', '45~60 秒', '1~2 分钟', '2~3 分钟'];
export const PAIN_PARTS: PainPart[] = ['肩', '肘', '腕', '背部', '膝'];
export const FEEL_LABELS: string[] = ['轻松', '正好', '吃力', '力竭'];
export const GOAL_ORDER: { type: GoalType; label: string }[] = [
  { type: 'keep', label: '保持不变' },
  { type: 'smooth', label: '力求顺利做满' },
  { type: 'mid', label: '中途加重' },
  { type: 'all', label: '全部加重' },
];
