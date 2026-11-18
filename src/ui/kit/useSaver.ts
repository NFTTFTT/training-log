import { useCallback } from 'react';
import { useToast } from './Toast';

export const SAVE_FAILED = '没保存上，请再点一次';

/** 把一次写入交给它：失败时弹“没保存上，请再点一次”，不悄悄丢掉 */
export function useSaver(): (work: Promise<unknown>) => void {
  const toast = useToast();
  return useCallback((work: Promise<unknown>) => {
    work.catch(err => {
      console.error(err);
      toast(SAVE_FAILED);
    });
  }, [toast]);
}
