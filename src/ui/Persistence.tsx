import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { requestPersistence } from '../data/device';

/** 浏览器给没给“持久存储”：null = 还不知道 */
export const PersistenceContext = createContext<boolean | null>(null);

export function PersistenceProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    requestPersistence().then(v => { if (alive) setPersisted(v); });
    return () => { alive = false; };
  }, []);
  return <PersistenceContext.Provider value={persisted}>{children}</PersistenceContext.Provider>;
}

export function usePersistence(): boolean | null {
  return useContext(PersistenceContext);
}
