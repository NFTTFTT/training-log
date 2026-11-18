import s from './kit.module.css';

/** 开关 */
export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (on: boolean) => void; label: string; hint?: string }) {
  return (
    <span className={s.toggleRow}>
      <span className={s.toggleText}>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={`${s.tg} ${on ? s.on : ''}`} onClick={() => onChange(!on)}>
        <i />
      </button>
    </span>
  );
}
