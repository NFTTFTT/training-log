import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState, type ChangeEvent } from 'react';
import { buildBackup, parseBackup, restoreBackup, type BackupFile } from '../../data/backup';
import { db } from '../../data/db';
import { getMeta, saveMeta } from '../../data/repo';
import { daysBetween, localDate, monthDay } from '../../domain/dates';
import { backupDue } from '../../domain/history';
import { ConfirmDialog } from '../kit/ConfirmDialog';
import { Icon } from '../kit/Icons';
import { PageHeader } from '../kit/PageHeader';
import { useToast } from '../kit/Toast';
import { usePersistence } from '../Persistence';
import css from './backup.module.css';

export type Exporter = (file: { filename: string; text: string }) => Promise<boolean>;

/** 能分享文件时用系统的分享（存到网盘等），否则下载。用户取消了就返回 false */
export const shareOrDownload: Exporter = async ({ filename, text }) => {
  const file = new File([text], filename, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], title: filename });
      return true;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return false;
      // 分享失败时退回到下载
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
};

const ERRORS = {
  unreadable: '这个文件读不出来',
  'not-ours': '这不是训练记录的备份文件',
  newer: '这个备份来自更新版本的 App，请先更新 App 再恢复',
} as const;

function summary(data: BackupFile): string {
  const dates = data.sessions.map(s => s.date).filter(Boolean).sort();
  if (!dates.length) return '文件里没有训练记录。';
  return `文件里有 ${data.sessions.length} 次训练（${monthDay(dates[0])} 到 ${monthDay(dates[dates.length - 1])}）。`;
}

export function BackupScreen({ exporter = shareOrDownload }: { exporter?: Exporter }) {
  const toast = useToast();
  const meta = useLiveQuery(() => getMeta(db), []);
  const sessionCount = useLiveQuery(() => db.sessions.count(), []);
  const persisted = usePersistence();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const exportNow = async () => {
    setBusy(true);
    try {
      const now = Date.now();
      const done = await exporter(await buildBackup(db, now));
      if (done) {
        await saveMeta(db, { lastExportAt: now });
        toast('导出好了');
      }
    } catch (err) {
      console.error(err);
      toast('导出没成功，请再试一次');
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    let text: string;
    try { text = await file.text(); } catch { setError(ERRORS.unreadable); return; }
    const parsed = parseBackup(text);
    if (!parsed.ok) { setError(ERRORS[parsed.reason]); return; }
    setPending(parsed.data);
  };

  const restore = async (data: BackupFile) => {
    setPending(null);
    setBusy(true);
    try {
      const now = Date.now();
      // 替换前先把现在的数据导出一份
      const before = await buildBackup(db, now);
      const saved = await exporter({ ...before, filename: before.filename.replace('.json', '-恢复前.json') });
      if (!saved) { toast('没有先存下现在的数据，这次没有恢复'); return; }
      await restoreBackup(db, data);
      toast('恢复好了');
    } catch (err) {
      console.error(err);
      setError('恢复没成功，现在的数据没有变');
    } finally {
      setBusy(false);
    }
  };

  const today = localDate(Date.now());
  const last = meta?.lastExportAt ?? null;
  const due = meta ? backupDue(last, Date.now()) : false;

  return (
    <div className={css.screen} data-testid="screen-backup">
      <PageHeader title="备份和恢复" />
      <div className={css.body}>
        <section className={css.card}>
          <h2 className={css.h}><Icon name="backup" size={22} />导出备份</h2>
          <p className={css.p}>把全部器械、计划和训练记录（现在 {sessionCount ?? '…'} 次训练）存成一个文件，通过分享存到网盘或别处。</p>
          <p className={`${css.p} ${due ? css.warn : ''}`}>
            {last === null ? '还没导出过。' : `上次导出：${monthDay(localDate(last))}（${daysBetween(localDate(last), today)} 天前）。`}
            {due && ' 超过 14 天没备份了，建议现在导出一份。'}
          </p>
          <button type="button" className={css.primary} disabled={busy} onClick={exportNow}>导出备份</button>
        </section>
        <section className={css.card}>
          <h2 className={css.h}><Icon name="swap" size={22} />用备份恢复</h2>
          <p className={css.p}>选一个以前导出的文件，确认后<b>整体替换</b>现在的数据。替换前会先把现在的数据导出一份。文件读不出来或者中途出错，现在的数据保持不动。</p>
          <label className={css.secondary}>
            选一个备份文件
            <input ref={inputRef} type="file" accept=".json,application/json" aria-label="选一个备份文件" className={css.file} onChange={onFile} disabled={busy} />
          </label>
          {error && <div className={css.err} role="alert">{error}</div>}
        </section>
        <section className={`${css.card} ${css.tips}`}>
          <h2 className={css.h}>数据存在哪里</h2>
          <ul className={css.ul}>
            <li>所有数据只存在这台平板的浏览器里，不会上传。</li>
            <li>请先把 App 安装到平板桌面再用（Chrome 菜单 → 添加到主屏幕 / 安装应用）。</li>
            <li><b>不要清除这个网站的数据</b>，否则记录会丢。</li>
            <li>{persisted === false ? '浏览器没有给“持久存储”，有可能自动清掉数据，请勤备份。' : persisted ? '浏览器已经给了“持久存储”。' : '正在确认浏览器给没给“持久存储”…'}</li>
          </ul>
        </section>
      </div>
      {pending && (
        <ConfirmDialog text="用这个备份替换现在的全部数据？" detail={<>{summary(pending)}<br />替换前会先把现在的数据导出一份。</>}
          okLabel="替换" danger onOk={() => restore(pending)} onCancel={() => setPending(null)} />
      )}
    </div>
  );
}
