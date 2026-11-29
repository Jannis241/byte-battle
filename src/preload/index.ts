import { contextBridge, ipcRenderer } from 'electron';
import { type BBApi, IPC } from '../shared/api';

const api = Object.fromEntries(
  (Object.entries(IPC) as [keyof BBApi, string][]).map(([method, channel]) => [
    method,
    (...args: unknown[]) => ipcRenderer.invoke(channel, ...args),
  ]),
) as unknown as BBApi;

contextBridge.exposeInMainWorld('bb', api);
contextBridge.exposeInMainWorld('bbPlatform', process.platform);
