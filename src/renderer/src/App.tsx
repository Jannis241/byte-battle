import { useEffect, useState } from 'react';
import { errorMessage } from './api';
import { ChatDock, Toaster } from './collab/Chat';
import { useCollab } from './collab/store';
import { TopBar } from './components/TopBar';
import { IconSpinner } from './components/ui';
import { ProblemList } from './pages/ProblemList';
import { ProblemPage } from './pages/ProblemPage';
import { SessionPage } from './pages/SessionPage';
import { StatsPage } from './pages/StatsPage';
import { SetupPage } from './pages/SetupPage';
import { useRoute } from './router';
import { useApp } from './store';

export function App() {
  const ready = useApp((s) => s.ready);
  const init = useApp((s) => s.init);
  const route = useRoute();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    init()
      .then(() => useCollab.getState().init())
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [init]);

  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <main className="min-h-0 flex-1">
        {error ? (
          <div className="p-8 text-bad">{error}</div>
        ) : !ready ? (
          <div className="flex h-full items-center justify-center gap-2 text-muted">
            <IconSpinner /> Loading…
          </div>
        ) : route.name === 'problem' ? (
          <ProblemPage key={route.slug} slug={route.slug} />
        ) : route.name === 'setup' ? (
          <SetupPage />
        ) : route.name === 'session' ? (
          <SessionPage />
        ) : route.name === 'stats' ? (
          <StatsPage />
        ) : (
          <ProblemList />
        )}
      </main>
      {ready && (
        <>
          <ChatDock />
          <Toaster />
        </>
      )}
    </div>
  );
}
