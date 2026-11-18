import type { Feel } from '../../domain/types';

const G = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** 4 个表情：轻松、正好、吃力、力竭（照草图） */
export function FaceIcon({ feel, size = 24 }: { feel: Feel; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} style={{ flex: 'none' }} aria-hidden="true" focusable="false" data-feel={feel}>
      {feel === 0 && (
        <g {...G}><circle cx="20" cy="20" r="17" /><path d="M11.5 17.5q3.5-4.5 7 0M21.5 17.5q3.5-4.5 7 0" /><path d="M11.5 23.5q8.5 10 17 0" /></g>
      )}
      {feel === 1 && (
        <>
          <g {...G}><circle cx="20" cy="20" r="17" /><path d="M13 26q7 5 14 0" /></g>
          <circle cx="14" cy="16.5" r="2.2" fill="currentColor" /><circle cx="26" cy="16.5" r="2.2" fill="currentColor" />
        </>
      )}
      {feel === 2 && (
        <>
          <g {...G}><circle cx="20" cy="20" r="17" /><path d="M10.5 12.5l6 2.2M29.5 12.5l-6 2.2" /><path d="M12.5 27.5q3.75-3.5 7.5 0t7.5 0" /></g>
          <circle cx="14" cy="18.5" r="2.2" fill="currentColor" /><circle cx="26" cy="18.5" r="2.2" fill="currentColor" />
          <path d="M32 4.5q3.6 4.6 0 7.4q-3.6-2.8 0-7.4z" fill="currentColor" opacity=".55" />
        </>
      )}
      {feel === 3 && (
        <g {...G}><circle cx="20" cy="20" r="17" /><path d="M11 13.5l6 6M17 13.5l-6 6M23 13.5l6 6M29 13.5l-6 6" /><ellipse cx="20" cy="28" rx="4.2" ry="3.4" /></g>
      )}
    </svg>
  );
}
