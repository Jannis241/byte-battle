/**
 * Starts one language server per language on request of the renderer and connects
 * it through a MessagePort (no polling, no extra IPC per message).
 */

import { MessageChannelMain, type MessagePortMain } from 'electron';
import type { Lang } from '../../core/lang';
import type { Toolchains } from '../../core/toolchains';
import type { LspStatus } from '../../shared/api';
import type { LspMessage } from './proxy';
import { type ServerLocations, serverSpec } from './servers';
import { type Session, startSession } from './session';

export interface LspManagerDeps {
  root: string;
  locations: ServerLocations;
  toolchains: () => Promise<Toolchains>;
  slugs: () => string[];
  onStatus: (status: LspStatus) => void;
}

export class LspManager {
  private readonly sessions = new Map<Lang, { session: Session; port: MessagePortMain }>();
  private readonly status = new Map<Lang, LspStatus>();

  constructor(private readonly deps: LspManagerDeps) {}

  private setStatus(s: LspStatus): void {
    this.status.set(s.lang, s);
    this.deps.onStatus(s);
  }

  getStatus(lang: Lang): LspStatus {
    return this.status.get(lang) ?? { lang, state: 'off' };
  }

  /** (Re)starts the server for `lang` and hands the client end of a fresh channel to `deliver`. */
  async connect(lang: Lang, deliver: (port: MessagePortMain) => void): Promise<LspStatus> {
    this.stop(lang);
    this.setStatus({ lang, state: 'starting' });
    const tools = await this.deps.toolchains();
    const spec = await serverSpec(lang, this.deps.root, this.deps.locations, tools, this.deps.slugs());
    if (!spec.ok) {
      const s: LspStatus = { lang, state: 'unavailable', detail: spec.reason };
      this.setStatus(s);
      return s;
    }
    const { port1, port2 } = new MessageChannelMain();
    const session = startSession(spec.spec, (msg) => port1.postMessage(msg), {
      onInitialized: () =>
        this.setStatus({ lang, state: 'ready', server: spec.spec.name, ...(spec.spec.warning ? { detail: spec.spec.warning } : {}) }),
      onExit: (detail) => {
        if (this.sessions.get(lang)?.session === session) {
          this.sessions.delete(lang);
          port1.close();
          this.setStatus({ lang, state: 'crashed', server: spec.spec.name, detail });
        }
      },
    });
    port1.on('message', (e) => session.fromClient(e.data as LspMessage));
    port1.start();
    this.sessions.set(lang, { session, port: port1 });
    deliver(port2);
    return this.getStatus(lang);
  }

  stop(lang: Lang): void {
    const s = this.sessions.get(lang);
    if (!s) return;
    this.sessions.delete(lang);
    s.session.stop();
    s.port.close();
  }

  stopAll(): void {
    for (const lang of [...this.sessions.keys()]) this.stop(lang);
  }
}
