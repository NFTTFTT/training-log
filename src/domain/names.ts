/** 去掉前后空格 */
export function normalizeName(s: string): string {
  return s.trim();
}

/** 去掉前后空格后完全一样才算同一个动作 */
export function sameName(a: string, b: string): boolean {
  return normalizeName(a) === normalizeName(b);
}
