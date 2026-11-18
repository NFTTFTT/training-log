/** 颜色太浅时用深色字，否则用白字 */
export function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#23272B' : '#fff';
}

export function isLight(hex: string): boolean {
  return inkOn(hex) !== '#fff';
}

/** 很淡的底色（弹力绳按钮没选中时） */
export function tint(hex: string, alpha = 0.14): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#F3F4F1';
  const n = parseInt(m[1], 16);
  const mix = (c: number) => Math.round(255 - (255 - c) * alpha);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/** 清单里已经没有的片画成这个灰色 */
export const GONE_PLATE = '#B9C0C5';
