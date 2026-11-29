import { create } from 'zustand';
import { DEFAULT_SETTINGS, type Lang, type LspStatus, type ProblemSummary, type Settings, type ToolchainInfo } from '../../shared/api';
import { api } from './api';
import { onLanguageServerStatus } from './lsp';

interface AppState {
  ready: boolean;
  settings: Settings;
  toolchains: ToolchainInfo[];
  problems: ProblemSummary[];
  lsp: Partial<Record<Lang, LspStatus>>;
  init(): Promise<void>;
  refreshProblems(): Promise<void>;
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

  async init() {
    onLanguageServerStatus((status) => set((st) => ({ lsp: { ...st.lsp, [status.lang]: status } })));
    const [settings, problems] = await Promise.all([api.getSettings(), api.listProblems()]);
    applyTheme(settings.theme);
    set({ settings, problems, ready: true });
    // toolchain detection can take a moment; the UI does not wait for it
    void api.toolchains().then((toolchains) => set({ toolchains }));
  },

  async refreshProblems() {
    set({ problems: await api.listProblems() });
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
