/**
 * Language servers in the editor: Monaco's LSP client, connected to the main process
 * through a MessagePort per language.
 */

import { MonacoLspClient, createTransportToWorker } from 'bb-monaco-lsp';
import { type BBEvents, LSP_PORT_MESSAGE, type Lang } from '../../shared/api';
import { api } from './api';

declare global {
  interface Window {
    bbEvents: BBEvents;
  }
}

const requested = new Set<Lang>();
let listening = false;

function listenForPorts(): void {
  if (listening) return;
  listening = true;
  window.addEventListener('message', (ev: MessageEvent) => {
    if (ev.source !== window || (ev.data as { type?: string } | null)?.type !== LSP_PORT_MESSAGE) return;
    const port = ev.ports[0];
    if (!port) return;
    port.start();
    // a MessagePort has the postMessage/addEventListener interface the transport expects
    new MonacoLspClient(createTransportToWorker(port as unknown as Worker));
  });
}

/**
 * Starts the language server for `lang` once per window. Monaco's client cannot be
 * disposed, so a restart (after a crash or a settings change) reloads the window.
 */
export function ensureLanguageServer(lang: Lang): void {
  listenForPorts();
  if (requested.has(lang)) return;
  requested.add(lang);
  void api.lspConnect(lang).catch(() => requested.delete(lang));
}

export function restartLanguageServers(): void {
  window.location.reload();
}

export function onLanguageServerStatus(listener: Parameters<BBEvents['onLspStatus']>[0]): () => void {
  return window.bbEvents.onLspStatus(listener);
}
