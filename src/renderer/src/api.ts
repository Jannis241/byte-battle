import type { BBApi } from '../../shared/api';

declare global {
  interface Window {
    bb: BBApi;
    bbPlatform: string;
  }
}

export const api: BBApi = window.bb;

export const isMac = window.bbPlatform === 'darwin';

/** Error text without Electron's "Error invoking remote method …" prefix. */
export function errorMessage(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return m.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '');
}
