/** 四舍五入到 0.01，去掉浮点误差 */
export function r2(x: number): number {
  const v = Math.round((x + Number.EPSILON * Math.sign(x)) * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
}

/** 49.5 → '49.5'，47 → '47'，36.25 → '36.25' */
export function fmt(x: number): string {
  return String(r2(x));
}

export function sum(xs: number[]): number {
  return r2(xs.reduce((a, b) => a + b, 0));
}
