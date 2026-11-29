import { initVimMode } from 'monaco-vim';
import { useEffect, useRef } from 'react';
import type { Lang } from '../../../shared/api';
import { ensureLanguageServer } from '../lsp';
import { getModel, monaco, setTheme } from '../monaco';
import { cx } from './ui';

interface Props {
  slug: string;
  lang: Lang;
  /** Content for a model that does not exist yet (draft or starter code). */
  initial: string;
  fontSize: number;
  theme: 'dark' | 'light';
  vimMode: boolean;
  languageServer: boolean;
  onChange: (code: string) => void;
  onRun: () => void;
  onSubmit: () => void;
}

declare global {
  interface Window {
    /** Test hook: read and replace the code of the visible editor. */
    __bbEditor?: { getValue(): string; setValue(code: string): void };
  }
}

export function CodeEditor({ slug, lang, initial, fontSize, theme, vimMode, languageServer, onChange, onRun, onSubmit }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const viewStates = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
  const callbacks = useRef({ onChange, onRun, onSubmit });
  callbacks.current = { onChange, onRun, onSubmit };

  useEffect(() => {
    const e = monaco.editor.create(host.current!, {
      automaticLayout: true,
      minimap: { enabled: false },
      fontFamily: "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, Consolas, monospace",
      fontSize,
      lineHeight: Math.round(fontSize * 1.55),
      scrollBeyondLastLine: false,
      padding: { top: 12, bottom: 12 },
      renderLineHighlight: 'all',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      bracketPairColorization: { enabled: true },
      guides: { bracketPairs: 'active', indentation: true },
      tabSize: 4,
      fixedOverflowWidgets: true,
      inlayHints: { enabled: 'on' },
      suggest: { showStatusBar: true, preview: true },
      quickSuggestions: { other: true, comments: false, strings: false },
    });
    editor.current = e;
    e.onDidChangeModelContent(() => callbacks.current.onChange(e.getValue()));
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Quote, () => callbacks.current.onRun());
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => callbacks.current.onSubmit());
    window.__bbEditor = {
      getValue: () => e.getValue(),
      setValue: (code: string) => e.getModel()?.setValue(code),
    };
    return () => {
      window.__bbEditor = undefined;
      e.dispose();
    };
    // the editor is created once; options are updated below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // switch models when problem or language changes, keeping cursor/scroll per model
  useEffect(() => {
    const e = editor.current;
    if (!e) return;
    const current = e.getModel();
    if (current) viewStates.current.set(current.uri.toString(), e.saveViewState());
    const model = getModel(slug, lang, initial);
    if (current !== model) {
      e.setModel(model);
      const vs = viewStates.current.get(model.uri.toString());
      if (vs) e.restoreViewState(vs);
    }
    e.focus();
  }, [slug, lang, initial]);

  useEffect(() => {
    editor.current?.updateOptions({ fontSize, lineHeight: Math.round(fontSize * 1.55) });
  }, [fontSize]);

  useEffect(() => setTheme(theme), [theme]);

  useEffect(() => {
    if (languageServer) ensureLanguageServer(lang);
  }, [lang, languageServer]);

  // Vim keybindings with a status line (mode, pending keys, ":" command input)
  useEffect(() => {
    const e = editor.current;
    if (!e || !vimMode) return;
    const vim = initVimMode(e, status.current);
    return () => {
      vim.dispose();
      if (status.current) status.current.textContent = '';
    };
  }, [vimMode]);

  return (
    <div className="flex h-full w-full flex-col">
      <div ref={host} className="min-h-0 flex-1" data-testid="code-editor" />
      <div ref={status} className={cx('vim-status', !vimMode && 'hidden')} data-testid="vim-status" />
    </div>
  );
}
