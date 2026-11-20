import type { Session } from './types';

/** 2026-11-19 前存下的“不适·下背”一律改成“背部”（下背本来就属于背部）；别的都不动，也不改传入的对象 */
export function renameLegacyPainParts(s: Session): Session {
  return {
    ...s,
    entries: s.entries.map(e => ({
      ...e,
      sets: e.sets.map(set => ((set.flags.painPart as string) === '下背'
        ? { ...set, flags: { ...set.flags, painPart: '背部' } }
        : set)),
    })),
  };
}
