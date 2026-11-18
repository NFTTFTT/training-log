import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useToast } from './kit/Toast';

/** 有新版本时显示“有新版本，点这里更新”，点了就换上新版本 */
export function UpdatePrompt() {
  const toast = useToast();
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  useEffect(() => {
    if (needRefresh) toast('有新版本，点这里更新', { action: () => { void updateServiceWorker(true); }, sticky: true });
  }, [needRefresh, toast, updateServiceWorker]);
  return null;
}
