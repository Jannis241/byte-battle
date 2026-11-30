import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/features/register.all';
import 'monaco-editor/languages/definitions/python/register';
import 'monaco-editor/languages/definitions/rust/register';
import 'monaco-editor/languages/definitions/cpp/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import type { Lang } from '../../shared/api';

(globalThis as unknown as { MonacoEnvironment: { getWorker: () => Worker } }).MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

monaco.editor.defineTheme('bb-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#15181d',
    'editor.lineHighlightBackground': '#1b1f25',
    'editorLineNumber.foreground': '#4b525e',
    'editorLineNumber.activeForeground': '#a3abb8',
    'editorGutter.background': '#15181d',
    'editorWidget.background': '#1b1f25',
  },
});

monaco.editor.defineTheme('bb-light', {
  base: 'vs',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#ffffff',
    'editor.lineHighlightBackground': '#f4f5f7',
  },
});

export const MONACO_LANG: Record<Lang, string> = { python: 'python', rust: 'rust', c: 'c' };
const EXT: Record<Lang, string> = { python: 'py', rust: 'rs', c: 'c' };

const models = new Map<string, monaco.editor.ITextModel>();

/** The model for one problem + language, created with `initial` on first use. */
export function getModel(slug: string, lang: Lang, initial: string): monaco.editor.ITextModel {
  const key = `${slug}/${lang}`;
  let m = models.get(key);
  if (!m || m.isDisposed()) {
    m = monaco.editor.createModel(initial, MONACO_LANG[lang], monaco.Uri.parse(`inmemory://bb/${slug}/solution.${EXT[lang]}`));
    m.updateOptions({ tabSize: 4, insertSpaces: true });
    // shared editing exchanges character offsets: both sides must use the same line ends
    m.setEOL(monaco.editor.EndOfLineSequence.LF);
    models.set(key, m);
  }
  return m;
}

/** The current text of a model, if it exists. */
export function peekModel(slug: string, lang: Lang): string | undefined {
  const m = models.get(`${slug}/${lang}`);
  return m && !m.isDisposed() ? m.getValue() : undefined;
}

/** Drops the models of a problem; the next getModel starts from its `initial` text again. */
export function disposeModels(slug: string): void {
  for (const [key, m] of models) {
    if (key.startsWith(`${slug}/`)) {
      models.delete(key);
      if (!m.isDisposed()) m.dispose();
    }
  }
}

export function setTheme(theme: 'dark' | 'light'): void {
  monaco.editor.setTheme(theme === 'dark' ? 'bb-dark' : 'bb-light');
}

export function colorize(code: string, lang: Lang): Promise<string> {
  return monaco.editor.colorize(code, MONACO_LANG[lang], { tabSize: 4 });
}

export { monaco };
