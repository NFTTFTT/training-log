import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import './styles/tokens.css';
import './styles/base.css';
import App from './App';
import { db } from './data/db';
import { ensureSeeded } from './data/repo';
import { toHash } from './router';
import { resumeRoute } from './startup';
import { PersistenceProvider } from './ui/Persistence';

const root = createRoot(document.getElementById('root')!);
const show = () => root.render(
  <StrictMode>
    <PersistenceProvider>
      <App />
    </PersistenceProvider>
  </StrictMode>,
);

// 第一次打开时写入预置的器械和计划；数据库打不开也照样显示画面（出错的画面由 ErrorBoundary 提示）
async function start() {
  await ensureSeeded(db);
  const route = resumeRoute(location.hash, await db.sessions.where('status').equals('active').toArray(), Date.now());
  if (route) location.replace(toHash(route));
}
start().catch(err => console.error(err)).finally(show);
