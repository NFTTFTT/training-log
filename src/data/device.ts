interface Sentinel { release(): Promise<void> }
type WakeLockNav = Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } };

/** 训练时屏幕保持常亮；页面重新可见时重新申请；返回释放函数；不支持时什么都不做 */
export function keepScreenOn(): () => void {
  const nav = navigator as WakeLockNav;
  const wakeLock = nav.wakeLock;
  if (!wakeLock) return () => {};
  let sentinel: Sentinel | null = null;
  let stopped = false;
  const acquire = async () => {
    try {
      const s = await wakeLock.request('screen');
      if (stopped) { s.release().catch(() => {}); return; }
      sentinel = s;
    } catch {
      // 浏览器拒绝（比如省电模式）时不打扰用户
    }
  };
  const onVisible = () => {
    if (!stopped && document.visibilityState === 'visible') void acquire();
  };
  void acquire();
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVisible);
    sentinel?.release().catch(() => {});
    sentinel = null;
  };
}

/** 请求“持久存储”，降低被浏览器自动清掉的风险。已经是持久的直接 true；不支持时 false */
export async function requestPersistence(): Promise<boolean> {
  const storage = (navigator as Navigator & { storage?: StorageManager }).storage;
  if (!storage || typeof storage.persist !== 'function') return false;
  try {
    if (typeof storage.persisted === 'function' && (await storage.persisted())) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
