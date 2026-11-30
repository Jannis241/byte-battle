import { contextBridge, ipcRenderer } from 'electron';
import { type BBApi, type BBEvents, EVENTS, IPC, LSP_PORT_MESSAGE, type LspStatus, type SessionEvent, type SetupProgress, type DebugEvent } from '../shared/api';

const api = Object.fromEntries(
  (Object.entries(IPC) as [keyof BBApi, string][]).map(([method, channel]) => [
    method,
    (...args: unknown[]) => ipcRenderer.invoke(channel, ...args),
  ]),
) as unknown as BBApi;

const events: BBEvents = {
  onLspStatus(listener) {
    const handler = (_e: Electron.IpcRendererEvent, status: LspStatus) => listener(status);
    ipcRenderer.on(EVENTS.lspStatus, handler);
    return () => ipcRenderer.removeListener(EVENTS.lspStatus, handler);
  },
  onSetupProgress(listener) {
    const handler = (_e: Electron.IpcRendererEvent, progress: SetupProgress) => listener(progress);
    ipcRenderer.on(EVENTS.setupProgress, handler);
    return () => ipcRenderer.removeListener(EVENTS.setupProgress, handler);
  },
  onDebugEvent(listener) {
    const handler = (_e: Electron.IpcRendererEvent, event: DebugEvent) => listener(event);
    ipcRenderer.on(EVENTS.debug, handler);
    return () => ipcRenderer.removeListener(EVENTS.debug, handler);
  },
  onSessionEvent(listener) {
    const handler = (_e: Electron.IpcRendererEvent, event: SessionEvent) => listener(event);
    ipcRenderer.on(EVENTS.session, handler);
    return () => ipcRenderer.removeListener(EVENTS.session, handler);
  },
};

// Message ports cannot pass through contextBridge; hand them to the page with postMessage.
ipcRenderer.on(EVENTS.lspPort, (event, msg: { lang: string }) => {
  window.postMessage({ type: LSP_PORT_MESSAGE, lang: msg.lang }, '*', event.ports);
});

contextBridge.exposeInMainWorld('bb', api);
contextBridge.exposeInMainWorld('bbEvents', events);
contextBridge.exposeInMainWorld('bbPlatform', process.platform);
