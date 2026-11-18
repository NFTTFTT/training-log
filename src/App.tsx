import { useEffect, useState } from 'react';
import { useRoute, type Route } from './router';
import { BackupScreen } from './ui/backup/BackupScreen';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { EquipmentScreen } from './ui/equipment/EquipmentScreen';
import { HistoryScreen } from './ui/history/HistoryScreen';
import { HomeScreen } from './ui/home/HomeScreen';
import { PlansScreen } from './ui/plans/PlansScreen';
import { ToastProvider } from './ui/kit/Toast';
import { TrainingScreen } from './ui/training/TrainingScreen';
import { UpdatePrompt } from './ui/UpdatePrompt';

export const MIN_WIDTH = 860;

function useWideEnough(): boolean {
  const [wide, setWide] = useState(() => window.innerWidth >= MIN_WIDTH);
  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= MIN_WIDTH);
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return wide;
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'train': return <TrainingScreen key={route.sessionId} sessionId={route.sessionId} />;
    case 'history': return <HistoryScreen exercise={route.exercise} />;
    case 'plans': return <PlansScreen />;
    case 'equipment': return <EquipmentScreen />;
    case 'backup': return <BackupScreen />;
    default: return <HomeScreen />;
  }
}

export default function App() {
  const wide = useWideEnough();
  const route = useRoute();
  if (!wide) {
    return (
      <div className="narrow-hint" role="alert">
        <p>请把 App 拉宽一点</p>
      </div>
    );
  }
  return (
    <ToastProvider>
      <ErrorBoundary>
        <Screen route={route} />
      </ErrorBoundary>
      <UpdatePrompt />
    </ToastProvider>
  );
}
