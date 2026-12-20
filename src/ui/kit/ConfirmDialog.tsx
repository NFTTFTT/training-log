import { useRef, type ReactNode } from 'react';
import s from './kit.module.css';

/** 先问一句：取消 / 确认 */
export function ConfirmDialog({ text, detail, okLabel, cancelLabel = '取消', danger, onOk, onCancel, onDismiss, armDelayMs = 0 }: {
  text: string; detail?: ReactNode; okLabel: string; cancelLabel?: string; danger?: boolean; onOk: () => void; onCancel: () => void;
  onDismiss?: () => void;   // 点外面：默认等于“取消”
  armDelayMs?: number;      // 框刚出来的这段时间里不响应确认键（防止连点的第二下直接确认）
}) {
  const shownAt = useRef(Date.now());
  const ok = () => {
    const dt = Date.now() - shownAt.current;
    if (dt < 0 || dt >= armDelayMs) onOk();
  };
  return (
    <div className={s.scrim} onClick={onDismiss ?? onCancel}>
      <div className={s.dialog} role="dialog" aria-modal="true" aria-label={text} onClick={e => e.stopPropagation()}>
        <p className={s.dialogText}>{text}</p>
        {detail && <div className={s.dialogDetail}>{detail}</div>}
        <div className={s.dialogActions}>
          <button type="button" className={s.btnGhost} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={danger ? s.btnDanger : s.btnPrimary} onClick={ok}>{okLabel}</button>
        </div>
      </div>
    </div>
  );
}
