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
import { GuidePage, LearnPage, PlanPage } from './pages/LearnPage';
import { MockPage } from './pages/MockPage';
import { RoadmapPage, TopicPage } from './pages/RoadmapPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { useMock } from './mock';
import { useDebug } from './debug';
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
      .then(() => {
        useCollab.getState().init();
        useDebug.getState().init();
        void useMock.getState().load();
      })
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
        ) : route.name === 'roadmap' ? (
          <RoadmapPage />
        ) : route.name === 'topic' ? (
          <TopicPage id={route.id} />
        ) : route.name === 'learn' ? (
          <LearnPage />
        ) : route.name === 'plan' ? (
          <PlanPage id={route.id} />
        ) : route.name === 'guide' ? (
          <GuidePage id={route.id} />
        ) : route.name === 'mock' ? (
          <MockPage />
        ) : route.name === 'playground' ? (
          <PlaygroundPage />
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
