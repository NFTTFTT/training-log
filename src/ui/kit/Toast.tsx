import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import s from './kit.module.css';

export interface ToastOptions { action?: () => void; sticky?: boolean }
type ShowToast = (text: string, opts?: ToastOptions) => void;

const ToastContext = createContext<ShowToast | null>(null);

interface Item { id: number; text: string; action?: () => void; sticky?: boolean }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setItems(list => list.filter(x => x.id !== id));
    const t = timers.current.get(id);
    if (t) { clearTimeout(t); timers.current.delete(id); }
  }, []);

  const show = useCallback<ShowToast>((text, opts = {}) => {
    const id = next.current++;
    setItems(list => [...list.filter(x => x.text !== text), { id, text, action: opts.action, sticky: opts.sticky }]);
    if (!opts.sticky) timers.current.set(id, setTimeout(() => dismiss(id), 3500));
  }, [dismiss]);

  useEffect(() => () => { for (const t of timers.current.values()) clearTimeout(t); }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={s.toasts} aria-live="polite">
        {items.map(t => (
          <button
            key={t.id}
            type="button"
            className={`${s.toast} ${t.action ? s.toastAction : ''}`}
            onClick={() => { t.action?.(); dismiss(t.id); }}
          >
            {t.text}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const consoleToast: ShowToast = text => { console.warn(text); };

/** 弹一条提示；在 ToastProvider 外面时退回到 console */
export function useToast(): ShowToast {
  return useContext(ToastContext) ?? consoleToast;
}
