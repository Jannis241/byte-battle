/** The running mock interview (if any). Survives reloads: the main process stores it. */

import { create } from 'zustand';
import type { MockConfig, MockSession } from '../../shared/api';
import { api, errorMessage } from './api';
import { disposeModels } from './monaco';
import { navigate } from './router';
import { useApp } from './store';

interface MockState {
  current: MockSession | null;
  history: MockSession[];
  error: string | null;
  load(): Promise<void>;
  start(config: MockConfig): Promise<void>;
  finish(): Promise<void>;
}

let ticker: ReturnType<typeof setInterval> | null = null;

export const useMock = create<MockState>((set, get) => {
  const watch = () => {
    if (ticker) clearInterval(ticker);
    ticker = setInterval(() => {
      const m = get().current;
      if (!m || m.finishedAt !== null) {
        if (ticker) clearInterval(ticker);
        ticker = null;
        return;
      }
      if (Date.now() >= m.endsAt) void get().finish();
    }, 500);
  };

  return {
    current: null,
    history: [],
    error: null,

    async load() {
      const all = await api.mocks();
      const running = all.find((m) => m.finishedAt === null) ?? null;
      set({ history: all, current: running ?? get().current });
      if (running) watch();
    },

    async start(config) {
      set({ error: null });
      try {
        const m = await api.startMock(config);
        // fresh editors with the starter code; the drafts stay untouched
        for (const slug of m.slugs) disposeModels(slug);
        set({ current: m, history: [m, ...get().history] });
        watch();
      } catch (e) {
        set({ error: errorMessage(e) });
      }
    },

    async finish() {
      const m = get().current;
      if (!m || m.finishedAt !== null) return;
      const done = await api.finishMock(m.id);
      set({ current: done, history: get().history.map((h) => (h.id === done.id ? done : h)) });
      navigate({ name: 'mock' });
      setTimeout(() => {
        for (const slug of done.slugs) disposeModels(slug);
      }, 100);
      void useApp.getState().refreshProblems();
    },
  };
});

/** The mock interview this problem belongs to, while it is running. */
export function activeMockFor(slug: string, now = Date.now()): MockSession | null {
  const m = useMock.getState().current;
  return m && m.finishedAt === null && now < m.endsAt && m.slugs.includes(slug) ? m : null;
}
