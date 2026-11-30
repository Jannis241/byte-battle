/**
 * Debugger state in the renderer: breakpoints (model decorations that move with
 * edits) and the running session.
 */

import { create } from 'zustand';
import type { TestInput } from '../../core/signature';
import type { DebugCommand, DebugEvent, DebugFrame, DebugOutcome, DebuggerInfo, Lang } from '../../shared/api';
import { api, errorMessage } from './api';
import { monaco } from './monaco';

// ---------------------------------------------------------------------------
// breakpoints
// ---------------------------------------------------------------------------

const breakpointIds = new Map<string, string[]>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const l of listeners) l();
}

export function onBreakpointsChange(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Current lines of the breakpoints in a model (they move when lines are inserted above). */
export function breakpointLines(model: monaco.editor.ITextModel): number[] {
  const ids = breakpointIds.get(model.uri.toString()) ?? [];
  const lines = ids.map((id) => model.getDecorationRange(id)?.startLineNumber).filter((l): l is number => l !== undefined);
  return [...new Set(lines)].sort((a, b) => a - b);
}

function setLines(model: monaco.editor.ITextModel, lines: number[]): void {
  const key = model.uri.toString();
  const decorations = lines.map((line) => ({
    range: new monaco.Range(line, 1, line, 1),
    options: {
      glyphMarginClassName: 'bb-breakpoint',
      glyphMarginHoverMessage: { value: 'Breakpoint – click to remove' },
      stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
    },
  }));
  breakpointIds.set(key, model.deltaDecorations(breakpointIds.get(key) ?? [], decorations));
  const s = useDebug.getState();
  if (s.status === 'running' || s.status === 'paused') void api.debugSetBreakpoints(breakpointLines(model));
  notify();
}

export function toggleBreakpoint(model: monaco.editor.ITextModel, line: number): void {
  const lines = breakpointLines(model);
  setLines(model, lines.includes(line) ? lines.filter((l) => l !== line) : [...lines, line]);
}

export function clearBreakpoints(model: monaco.editor.ITextModel): void {
  setLines(model, []);
}

// ---------------------------------------------------------------------------
// session
// ---------------------------------------------------------------------------

export type DebugStatus = 'idle' | 'starting' | 'running' | 'paused' | 'ended';

interface DebugState {
  status: DebugStatus;
  /** What is being debugged. */
  target: { slug: string; lang: Lang; caseIndex: number } | null;
  frames: DebugFrame[];
  frameIndex: number;
  stop: { reason: string; text?: string } | null;
  /** Increases with every stop: variable references of older stops are invalid. */
  stopId: number;
  output: string;
  outcome: DebugOutcome | null;
  error: { message: string; compileOutput?: string } | null;
  debuggers: DebuggerInfo[];
  init(): void;
  start(req: { slug: string; lang: Lang; code: string; input: TestInput; breakpoints: number[]; caseIndex: number }): Promise<void>;
  command(cmd: DebugCommand): void;
  stopSession(): void;
  selectFrame(i: number): void;
  close(): void;
}

let initialized = false;

export const useDebug = create<DebugState>((set, get) => ({
  status: 'idle',
  target: null,
  frames: [],
  frameIndex: 0,
  stop: null,
  stopId: 0,
  output: '',
  outcome: null,
  error: null,
  debuggers: [],

  init() {
    if (initialized) return;
    initialized = true;
    void api.debuggers().then((debuggers) => set({ debuggers }));
    window.bbEvents.onDebugEvent((e: DebugEvent) => {
      const s = get();
      if (s.status === 'idle') return;
      switch (e.type) {
        case 'stopped':
          set({ status: 'paused', frames: e.frames, frameIndex: 0, stop: { reason: e.reason, ...(e.text ? { text: e.text } : {}) }, stopId: s.stopId + 1 });
          return;
        case 'running':
          set({ status: 'running', stop: null });
          return;
        case 'output':
          set({ output: (s.output + e.text).slice(-200_000) });
          return;
        case 'ended':
          set({ status: 'ended', frames: [], stop: null, outcome: e.outcome });
          return;
      }
    });
  },

  async start(req) {
    const { caseIndex, ...rest } = req;
    set({
      status: 'starting',
      target: { slug: req.slug, lang: req.lang, caseIndex },
      frames: [],
      frameIndex: 0,
      stop: null,
      output: '',
      outcome: null,
      error: null,
    });
    try {
      const r = await api.debugStart(rest);
      if (!r.ok) set({ status: 'ended', error: { message: r.message, ...(r.compileOutput ? { compileOutput: r.compileOutput } : {}) } });
      // events may have arrived already; only move on from "starting"
      else if (get().status === 'starting') set({ status: 'running' });
    } catch (e) {
      set({ status: 'ended', error: { message: errorMessage(e) } });
    }
  },

  command(cmd) {
    if (get().status !== 'paused') return;
    set({ status: 'running', stop: null });
    void api.debugCommand(cmd);
  },

  stopSession() {
    if (get().status === 'idle' || get().status === 'ended') return;
    void api.debugStop();
  },

  selectFrame(i) {
    set({ frameIndex: i });
  },

  close() {
    get().stopSession();
    set({ status: 'idle', target: null, frames: [], output: '', outcome: null, error: null, stop: null });
  },
}));
