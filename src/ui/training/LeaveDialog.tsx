import { useState } from 'react';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import s from '../kit/kit.module.css';

/** 第二步的说明：做过组时说丢掉几组，一组没做时只说不会记下来 */
export function cancelDetail(doneSets: number): string {
  return doneSets > 0
    ? `已经做的 ${doneSets} 组都不保存，这次训练不会出现在记录里。`
    : '这次训练不会出现在记录里。';
}

/**
 * 训练中点“主菜单”时先问：留在这里 / 保留，下次接着练 / 取消训练，不记录。
 * 选“取消”还要再确认一次；点框外面都等于不走。
 */
export function LeaveDialog({ doneSets, onStay, onKeep, onCancelTraining, armDelayMs = 0 }: {
  doneSets: number; onStay: () => void; onKeep: () => void; onCancelTraining: () => void;
  armDelayMs?: number;   // 第二步刚出来的这段时间里不响应“取消训练”（双击的第二下不算确认）
}) {
  const [step, setStep] = useState<'ask' | 'confirm'>('ask');
  if (step === 'confirm') {
    return (
      <ConfirmDialog text="取消这次训练？" detail={cancelDetail(doneSets)} okLabel="取消训练" cancelLabel="继续练" danger
        onOk={onCancelTraining} onCancel={onStay} armDelayMs={armDelayMs} />
    );
  }
  return (
    <div className={s.scrim} onClick={onStay}>
      <div className={`${s.dialog} ${s.dialogWide}`} role="dialog" aria-modal="true" aria-label="回主菜单？" onClick={e => e.stopPropagation()}>
        <p className={s.dialogText}>回主菜单？</p>
        <div className={s.dialogActions}>
          <button type="button" className={s.btnGhost} onClick={onStay}>留在这里</button>
          <button type="button" className={s.btnPrimary} onClick={onKeep}>保留，下次接着练</button>
          <button type="button" className={s.btnDangerGhost} onClick={() => setStep('confirm')}>取消训练，不记录</button>
        </div>
      </div>
    </div>
  );
}
