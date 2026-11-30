import { initVimMode } from 'monaco-vim';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../../../shared/api';
import type { Role } from '../../../shared/collab';
import { bindEditor, setPeerLabel } from '../collab/yjs';
import { breakpointLines, toggleBreakpoint } from '../debug';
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
  /** Blocks typing, with the reason shown when someone tries. */
  readOnly?: string | false;
  /** Pair programming: edit together with the partner. */
  shared?: { role: Role; peerName: string; epoch: number; onDocReady: (key: string) => void };
  /** Breakpoints in the glyph margin (click to toggle). */
  breakpoints?: boolean;
  /** The debugger is paused on this line of the visible model. */
  pausedLine?: number | null;
}

declare global {
  interface Window {
    /** Test hook: read and replace the code of the visible editor. */
    __bbEditor?: {
      getValue(): string;
      setValue(code: string): void;
      toggleBreakpoint(line: number): void;
      breakpoints(): number[];
    };
  }
}

/** The editor that is currently on screen, so that other panels can point at a line. */
let activeEditor: monaco.editor.IStandaloneCodeEditor | null = null;

/** Scrolls the visible editor to a line and selects it. */
export function focusEditorLine(line: number) {
  const e = activeEditor;
  const model = e?.getModel();
  if (!e || !model || line < 1 || line > model.getLineCount()) return;
  e.revealLineInCenter(line);
  e.setSelection({ startLineNumber: line, startColumn: model.getLineFirstNonWhitespaceColumn(line) || 1, endLineNumber: line, endColumn: model.getLineMaxColumn(line) });
  e.focus();
}

export function CodeEditor({
  slug,
  lang,
  initial,
  fontSize,
  theme,
  vimMode,
  languageServer,
  onChange,
  onRun,
  onSubmit,
  readOnly,
  shared,
  breakpoints = false,
  pausedLine = null,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const viewStates = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
  const callbacks = useRef({ onChange, onRun, onSubmit, onDocReady: shared?.onDocReady });
  callbacks.current = { onChange, onRun, onSubmit, onDocReady: shared?.onDocReady };
  const [waiting, setWaiting] = useState(false);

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
    activeEditor = e;
    e.onDidChangeModelContent(() => callbacks.current.onChange(e.getValue()));
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Quote, () => callbacks.current.onRun());
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => callbacks.current.onSubmit());
    window.__bbEditor = {
      getValue: () => e.getValue(),
      setValue: (code: string) => e.getModel()?.setValue(code),
      toggleBreakpoint: (line: number) => {
        const m = e.getModel();
        if (m) toggleBreakpoint(m, line);
      },
      breakpoints: () => {
        const m = e.getModel();
        return m ? breakpointLines(m) : [];
      },
    };
    return () => {
      window.__bbEditor = undefined;
      if (activeEditor === e) activeEditor = null;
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

  // pair programming: bind the visible model to the shared document
  const sharedRole = shared?.role;
  const sharedEpoch = shared?.epoch;
  useEffect(() => {
    const e = editor.current;
    if (!e || !sharedRole) return;
    const key = `${slug}/${lang}`;
    const binding = bindEditor(e, getModel(slug, lang, initial), key, sharedRole, () => callbacks.current.onDocReady?.(key), setWaiting);
    return () => binding.dispose();
  }, [slug, lang, initial, sharedRole, sharedEpoch]);

  useEffect(() => {
    if (shared?.peerName) setPeerLabel(shared.peerName);
  }, [shared?.peerName]);

  useEffect(() => {
    const reason = readOnly || (waiting ? 'Waiting for the shared code…' : '');
    editor.current?.updateOptions({ readOnly: !!reason, readOnlyMessage: reason ? { value: reason } : undefined });
  }, [readOnly, waiting]);

  // breakpoints: click in the glyph margin
  useEffect(() => {
    const e = editor.current;
    if (!e || !breakpoints) return;
    e.updateOptions({ glyphMargin: true });
    const sub = e.onMouseDown((ev) => {
      if (ev.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) return;
      const line = ev.target.position?.lineNumber;
      const model = e.getModel();
      if (line && model) toggleBreakpoint(model, line);
    });
    return () => {
      sub.dispose();
      e.updateOptions({ glyphMargin: false });
    };
  }, [breakpoints]);

  // the line the debugger is paused on
  useEffect(() => {
    const e = editor.current;
    if (!e || !pausedLine) return;
    const collection = e.createDecorationsCollection([
      {
        range: new monaco.Range(pausedLine, 1, pausedLine, 1),
        options: { isWholeLine: true, className: 'bb-debug-line', glyphMarginClassName: 'bb-debug-arrow' },
      },
    ]);
    e.revealLineInCenterIfOutsideViewport(pausedLine);
    return () => collection.clear();
  }, [pausedLine, slug, lang]);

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
