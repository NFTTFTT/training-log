import { sameName } from './names';
import type { Plan, Session } from './types';

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return 'plan-' + crypto.randomUUID();
  return 'plan-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** 同一个计划里有没有别的动作叫这个名字 */
export function duplicateInPlan(name: string, plan: Plan, selfIndex: number | null): boolean {
  return plan.exercises.some((e, i) => i !== selfIndex && sameName(e.name, name));
}

/** 其他计划（含留档）里的同名动作 */
export function nameCollision(
  name: string, plans: Plan[], self: { planId: string; index: number } | null,
): { planId: string; index: number; planName: string } | null {
  for (const plan of plans) {
    if (self && plan.id === self.planId) continue;
    const index = plan.exercises.findIndex(e => sameName(e.name, name));
    if (index >= 0) return { planId: plan.id, index, planName: plan.name };
  }
  return null;
}

export function moveExercise(plan: Plan, from: number, to: number): Plan {
  const list = [...plan.exercises];
  if (from < 0 || from >= list.length) return plan;
  const [item] = list.splice(from, 1);
  list.splice(Math.max(0, Math.min(list.length, to)), 0, item);
  return { ...plan, exercises: list };
}

/** 最近一次训练的计划在轮换里的下一个；没训练过或不在轮换里 → 第一个 */
export function nextPlanId(rotation: string[], sessions: Session[]): string {
  if (!rotation.length) return '';
  let latest: Session | null = null;
  for (const s of sessions) if (!latest || s.startedAt > latest.startedAt) latest = s;
  if (!latest) return rotation[0];
  const i = rotation.indexOf(latest.planId);
  return i < 0 ? rotation[0] : rotation[(i + 1) % rotation.length];
}

export function copyPlan(src: Plan | null, letter: string, name: string): Plan {
  return {
    id: newId(), letter, name, archived: false, archivedAt: null,
    exercises: src ? src.exercises.map(e => ({ ...e })) : [],
  };
}

/** 换新计划：旧的进留档，新的放在轮换里同一个位置 */
export function replacePlan(rotation: string[], plans: Plan[], oldId: string, fresh: Plan, now: number): { rotation: string[]; plans: Plan[] } {
  const inRotation = rotation.includes(oldId);
  return {
    rotation: inRotation ? rotation.map(id => (id === oldId ? fresh.id : id)) : [...rotation, fresh.id],
    plans: [...plans.map(p => (p.id === oldId ? { ...p, archived: true, archivedAt: now } : p)), fresh],
  };
}
