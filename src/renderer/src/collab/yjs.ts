/**
 * Shared code for pair programming: one Y.Doc per session, one Y.Text per
 * problem + language, bound to the Monaco model, plus the partner's cursor.
 */

import * as Y from 'yjs';
import { monaco } from '../monaco';

const LOCAL = Symbol('local-editor');
const REMOTE = Symbol('remote');

let doc = new Y.Doc();
let sender: ((msg: { t: 'yjs'; u: string } | { t: 'cursor'; key: string; anchor: string; head: string }) => void) | null = null;
const cursorListeners = new Set<() => void>();
const peerCursors = new Map<string, { anchor: Uint8Array; head: Uint8Array }>();
/** Shared texts the host has filled (they may be empty on purpose). */
const readyKeys = new Set<string>();
const readyListeners = new Set<(key: string) => void>();

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(text: string): Uint8Array {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function onUpdate(update: Uint8Array, origin: unknown): void {
  if (origin !== REMOTE) sender?.({ t: 'yjs', u: toBase64(update) });
}

/** Starts a fresh shared document (new session); `send` delivers messages to the partner. */
export function resetDoc(send: typeof sender): void {
  doc.off('update', onUpdate);
  doc.destroy();
  doc = new Y.Doc();
  doc.on('update', onUpdate);
  sender = send;
  peerCursors.clear();
  readyKeys.clear();
}

/** The host announced that `key` holds its text: the guest may start editing. */
export function markDocReady(key: string): void {
  readyKeys.add(key);
  for (const l of readyListeners) l(key);
}

export function fullState(): string {
  return toBase64(Y.encodeStateAsUpdate(doc));
}

export function applyRemoteUpdate(update: string): void {
  Y.applyUpdate(doc, fromBase64(update), REMOTE);
}

export function applyRemoteCursor(key: string, anchor: string, head: string): void {
  peerCursors.set(key, { anchor: fromBase64(anchor), head: fromBase64(head) });
  for (const l of cursorListeners) l();
}

export function textLength(key: string): number {
  return doc.getText(key).length;
}

/** The partner's name above their cursor (a CSS rule, since Monaco decorations carry no text). */
export function setPeerLabel(name: string): void {
  let style = document.getElementById('bb-peer-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'bb-peer-style';
    document.head.appendChild(style);
  }
  const escaped = name.replace(/[\\"]/g, (c) => `\\${c}`).replace(/[\n\r]/g, ' ');
  style.textContent = `.bb-peer-caret::after { content: "${escaped}"; }`;
}

/**
 * Keeps `model` and the shared text `key` in sync and shows the partner's cursor.
 * The host fills an empty shared text from its editor; the guest waits read-only
 * until the host's text arrives (`ready`).
 */
export function bindEditor(
  editor: monaco.editor.IStandaloneCodeEditor,
  model: monaco.editor.ITextModel,
  key: string,
  role: 'host' | 'guest',
  onDocReady: () => void,
  /** true while the guest waits for the host's text (the editor should be read-only). */
  onWaiting: (waiting: boolean) => void,
): { dispose(): void } {
  const ytext = doc.getText(key);
  let applying = false;
  let ready = false;

  const setModelText = (text: string) => {
    if (model.getValue() === text) return;
    applying = true;
    try {
      model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
    } finally {
      applying = false;
    }
  };

  const becomeReady = () => {
    if (ready) return;
    ready = true;
    setModelText(ytext.toString());
    onWaiting(false);
  };

  if (role === 'host') {
    if (ytext.length === 0 && model.getValueLength() > 0) doc.transact(() => ytext.insert(0, model.getValue()), LOCAL);
    becomeReady();
    onDocReady();
  } else if (ytext.length > 0 || readyKeys.has(key)) {
    becomeReady();
  } else {
    onWaiting(true);
  }
  const readyListener = (k: string) => {
    if (k === key) becomeReady();
  };
  readyListeners.add(readyListener);

  const observer = (event: Y.YTextEvent) => {
    if (event.transaction.origin === LOCAL) return;
    if (!ready) {
      if (ytext.length > 0) becomeReady();
      return;
    }
    applying = true;
    try {
      let index = 0;
      for (const op of event.delta) {
        if (op.retain !== undefined) {
          index += op.retain;
        } else if (op.insert !== undefined) {
          const text = typeof op.insert === 'string' ? op.insert : '';
          const pos = model.getPositionAt(index);
          model.applyEdits([{ range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text }]);
          index += text.length;
        } else if (op.delete !== undefined) {
          const start = model.getPositionAt(index);
          const end = model.getPositionAt(index + op.delete);
          model.applyEdits([{ range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column), text: '' }]);
        }
      }
    } finally {
      applying = false;
    }
    drawPeerCursor();
  };
  ytext.observe(observer);

  const changeSub = model.onDidChangeContent((e) => {
    if (applying || !ready) return;
    const changes = [...e.changes].sort((a, b) => b.rangeOffset - a.rangeOffset);
    doc.transact(() => {
      for (const c of changes) {
        if (c.rangeLength > 0) ytext.delete(c.rangeOffset, c.rangeLength);
        if (c.text) ytext.insert(c.rangeOffset, c.text);
      }
    }, LOCAL);
  });

  // my cursor -> partner
  let cursorTimer: ReturnType<typeof setTimeout> | null = null;
  const selectionSub = editor.onDidChangeCursorSelection(() => {
    if (editor.getModel() !== model || cursorTimer) return;
    cursorTimer = setTimeout(() => {
      cursorTimer = null;
      const sel = editor.getSelection();
      if (!sel || !ready) return;
      const anchor = Y.createRelativePositionFromTypeIndex(ytext, model.getOffsetAt(sel.getSelectionStart()));
      const head = Y.createRelativePositionFromTypeIndex(ytext, model.getOffsetAt(sel.getPosition()));
      sender?.({ t: 'cursor', key, anchor: toBase64(Y.encodeRelativePosition(anchor)), head: toBase64(Y.encodeRelativePosition(head)) });
    }, 60);
  });

  // partner's cursor -> decorations
  const decorations = editor.createDecorationsCollection();
  function drawPeerCursor(): void {
    const c = peerCursors.get(key);
    if (!c || editor.getModel() !== model) return decorations.clear();
    const a = Y.createAbsolutePositionFromRelativePosition(Y.decodeRelativePosition(c.anchor), doc);
    const h = Y.createAbsolutePositionFromRelativePosition(Y.decodeRelativePosition(c.head), doc);
    if (!a || !h) return decorations.clear();
    const start = model.getPositionAt(Math.min(a.index, h.index));
    const end = model.getPositionAt(Math.max(a.index, h.index));
    const head = model.getPositionAt(h.index);
    const list: monaco.editor.IModelDeltaDecoration[] = [
      {
        range: new monaco.Range(head.lineNumber, head.column, head.lineNumber, head.column),
        options: { beforeContentClassName: 'bb-peer-caret', stickiness: 1 },
      },
    ];
    if (a.index !== h.index) {
      list.push({ range: new monaco.Range(start.lineNumber, start.column, end.lineNumber, end.column), options: { className: 'bb-peer-selection' } });
    }
    decorations.set(list);
  }
  cursorListeners.add(drawPeerCursor);
  drawPeerCursor();

  return {
    dispose: () => {
      readyListeners.delete(readyListener);
      ytext.unobserve(observer);
      changeSub.dispose();
      selectionSub.dispose();
      if (cursorTimer) clearTimeout(cursorTimer);
      cursorListeners.delete(drawPeerCursor);
      decorations.clear();
      onWaiting(false);
    },
  };
}
