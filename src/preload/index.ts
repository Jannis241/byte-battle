import { contextBridge, ipcRenderer } from 'electron';
import { type BBApi, type BBEvents, EVENTS, IPC, LSP_PORT_MESSAGE, type LspStatus } from '../shared/api';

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
};

// Message ports cannot pass through contextBridge; hand them to the page with postMessage.
ipcRenderer.on(EVENTS.lspPort, (event, msg: { lang: string }) => {
  window.postMessage({ type: LSP_PORT_MESSAGE, lang: msg.lang }, '*', event.ports);
});

contextBridge.exposeInMainWorld('bb', api);
contextBridge.exposeInMainWorld('bbEvents', events);
contextBridge.exposeInMainWorld('bbPlatform', process.platform);
