import { Icon } from './Icons';
import s from './kit.module.css';

/** − 数字 + */
export function Stepper({ value, onMinus, onPlus, minusDisabled, plusDisabled, unit, big }: {
  value: string; onMinus: () => void; onPlus: () => void; minusDisabled?: boolean; plusDisabled?: boolean; unit?: string; big?: boolean;
}) {
  return (
    <span className={`${s.stepper} ${big ? s.stepperBig : ''}`}>
      <button type="button" aria-label="减" onClick={onMinus} disabled={minusDisabled}><Icon name="minus" size={18} /></button>
      <span className={`num ${s.stepVal}`}>{value}</span>
      {unit && <span className={s.stepUnit}>{unit}</span>}
      <button type="button" aria-label="加" onClick={onPlus} disabled={plusDisabled}><Icon name="plus" size={18} /></button>
    </span>
  );
}
