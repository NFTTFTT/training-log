import type { ReactNode } from 'react';
import { navigate } from '../../router';
import s from './kit.module.css';

/** 各画面的顶栏：‹ 主菜单 | 标题 | 右边的东西 */
export function PageHeader({ title, right, back = true }: { title: ReactNode; right?: ReactNode; back?: boolean }) {
  return (
    <header className={s.pageHd}>
      {back && (
        <button type="button" className={s.backBtn} onClick={() => navigate({ name: 'home' })}>
          <span aria-hidden="true">‹</span> 主菜单
        </button>
      )}
      <h1 className={s.pageTitle}>{title}</h1>
      <span className={s.grow} />
      {right}
    </header>
  );
}
