import s from './kit.module.css';

/** 分段选择 */
export function Seg<T extends string | number>({ options, value, onChange, big }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; big?: boolean;
}) {
  return (
    <span className={`${s.seg} ${big ? s.segBig : ''}`} role="group">
      {options.map(o => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} className={o.value === value ? s.on : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </span>
  );
}
