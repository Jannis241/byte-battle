import { create } from 'zustand';
import {
  DEFAULT_SETTINGS,
  type Lang,
  type LspStatus,
  type ProblemListInfo,
  type ProblemSummary,
  type RoadmapTopic,
  type Settings,
  type ToolchainInfo,
} from '../../shared/api';
import { api } from './api';
import { onLanguageServerStatus } from './lsp';

interface AppState {
  ready: boolean;
  settings: Settings;
  toolchains: ToolchainInfo[];
  problems: ProblemSummary[];
  lsp: Partial<Record<Lang, LspStatus>>;
  /** Favorites and the person's own problem lists. */
  lists: ProblemListInfo[];
  /** The learning roadmap (topics with their problems). */
  roadmap: RoadmapTopic[];
  init(): Promise<void>;
  refreshProblems(): Promise<void>;
  refreshLists(): Promise<void>;
  setInList(id: number, slug: string, member: boolean): Promise<void>;
  refreshToolchains(): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
}

function applyTheme(theme: Settings['theme']): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export const useApp = create<AppState>((set) => ({
  ready: false,
  settings: DEFAULT_SETTINGS,
  toolchains: [],
  problems: [],
  lsp: {},
  lists: [],
  roadmap: [],

  async init() {
    onLanguageServerStatus((status) => set((st) => ({ lsp: { ...st.lsp, [status.lang]: status } })));
    const [settings, problems, lists, roadmap] = await Promise.all([api.getSettings(), api.listProblems(), api.lists(), api.roadmap()]);
    applyTheme(settings.theme);
    set({ settings, problems, lists, roadmap, ready: true });
    // toolchain detection can take a moment; the UI does not wait for it
    void api.toolchains().then((toolchains) => set({ toolchains }));
  },

  async refreshProblems() {
    set({ problems: await api.listProblems() });
  },

  async refreshLists() {
    set({ lists: await api.lists() });
  },

  async setInList(id, slug, member) {
    await api.setInList(id, slug, member);
    set({ lists: await api.lists() });
  },

  async refreshToolchains() {
    set({ toolchains: await api.toolchains() });
  },

  async updateSettings(patch) {
    const settings = await api.setSettings(patch);
    applyTheme(settings.theme);
    set({ settings });
  },
}));
