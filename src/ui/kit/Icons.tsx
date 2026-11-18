import type { CSSProperties, ReactNode } from 'react';

export type IconName =
  | 'check' | 'minus' | 'plus' | 'left' | 'right' | 'down' | 'up' | 'edit' | 'flag' | 'drop'
  | 'plate' | 'bar' | 'db' | 'band' | 'face' | 'trash' | 'close' | 'grip' | 'chart' | 'list'
  | 'gear' | 'backup' | 'play' | 'swap';

const S = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const PATHS: Record<IconName, ReactNode> = {
  check: <path d="M5 12.5l4.2 4.2L19 7" {...S} strokeWidth={2.6} />,
  minus: <path d="M6 12h12" {...S} strokeWidth={2.6} />,
  plus: <path d="M6 12h12M12 6v12" {...S} strokeWidth={2.6} />,
  left: <path d="M15 5l-7 7 7 7" {...S} strokeWidth={2.4} />,
  right: <path d="M9 5l7 7-7 7" {...S} strokeWidth={2.4} />,
  down: <path d="M6 9l6 6 6-6" {...S} strokeWidth={2.4} />,
  up: <path d="M6 15l6-6 6 6" {...S} strokeWidth={2.4} />,
  edit: <path d="M4.5 19.5h4l10-10-4-4-10 10v4z" {...S} strokeWidth={2} />,
  flag: <path d="M6 21V4h11l-2.5 4.5L17 13H6" {...S} strokeWidth={2} />,
  drop: <path d="M3 6h6v5h6v5h6" {...S} strokeWidth={2.2} />,
  plate: <><circle cx="12" cy="12" r="9" {...S} strokeWidth={2.2} /><circle cx="12" cy="12" r="2.6" fill="currentColor" /></>,
  bar: <><path d="M1.5 12h21" stroke="currentColor" strokeWidth={2} /><rect x="4.5" y="6.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="16.5" y="6.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="8" y="8.5" width="2" height="7" rx="1" fill="currentColor" /><rect x="14" y="8.5" width="2" height="7" rx="1" fill="currentColor" /></>,
  db: <><path d="M7 12h10" stroke="currentColor" strokeWidth={2.2} /><rect x="2.5" y="7.5" width="5" height="9" rx="1.5" fill="currentColor" /><rect x="16.5" y="7.5" width="5" height="9" rx="1.5" fill="currentColor" /></>,
  band: <rect x="2.5" y="8" width="19" height="8" rx="4" {...S} strokeWidth={2.2} />,
  face: <><circle cx="12" cy="12" r="9.5" {...S} strokeWidth={1.8} /><circle cx="8.8" cy="10" r="1.3" fill="currentColor" /><circle cx="15.2" cy="10" r="1.3" fill="currentColor" /><path d="M8.3 14.6c1 1.2 2.2 1.8 3.7 1.8s2.7-.6 3.7-1.8" {...S} strokeWidth={1.8} /></>,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v6M13.5 10.5v6" {...S} strokeWidth={2} />,
  close: <path d="M6 6l12 12M18 6L6 18" {...S} strokeWidth={2.4} />,
  grip: <><circle cx="9" cy="6" r="1.6" fill="currentColor" /><circle cx="15" cy="6" r="1.6" fill="currentColor" /><circle cx="9" cy="12" r="1.6" fill="currentColor" /><circle cx="15" cy="12" r="1.6" fill="currentColor" /><circle cx="9" cy="18" r="1.6" fill="currentColor" /><circle cx="15" cy="18" r="1.6" fill="currentColor" /></>,
  chart: <path d="M4 4v16h16M7.5 15l4-4.5 3 3L20 7" {...S} strokeWidth={2.2} />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5" {...S} strokeWidth={2.4} />,
  gear: <><circle cx="12" cy="12" r="3.2" {...S} strokeWidth={2} /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" {...S} strokeWidth={2} /></>,
  backup: <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" {...S} strokeWidth={2.2} />,
  play: <path d="M8 5.5v13l10-6.5z" fill="currentColor" />,
  swap: <path d="M7 7h11l-3-3M17 17H6l3 3" {...S} strokeWidth={2.2} />,
};

export function Icon({ name, size = 20, style, className }: { name: IconName; size?: number; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ flex: 'none', ...style }} className={className} aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

/** 器械图标 */
export function EquipIcon({ kind, size = 20 }: { kind: 'barbell' | 'dumbbell' | 'band'; size?: number }) {
  return <Icon name={kind === 'barbell' ? 'bar' : kind === 'dumbbell' ? 'db' : 'band'} size={size} />;
}
