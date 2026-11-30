/** Finding sessions on the LAN via mDNS / DNS-SD (Bonjour). No Electron dependency. */

import { Bonjour, type Browser, type Service } from 'bonjour-service';
import os from 'node:os';

export const SERVICE_TYPE = 'bytebattle';

export interface FoundSession {
  id: string;
  name: string;
  host: string;
  addresses: string[];
  port: number;
}

/** IPv4 addresses of this computer on the LAN (shown to the host for manual joining). */
export function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family === 'IPv4' && !a.internal) out.push(a.address);
    }
  }
  return out;
}

export class Discovery {
  private bonjour: Bonjour | null = null;
  private browser: Browser | null = null;
  private published: Service | null = null;

  /** Multicast errors (no network, VPN, firewall) are reported, never thrown: joining by IP still works. */
  constructor(private readonly onError: (message: string) => void = () => {}) {}

  private instance(): Bonjour {
    // without an error callback bonjour-service throws from a socket callback and crashes the process
    this.bonjour ??= new Bonjour({}, (err: Error) => this.onError(`Network discovery is not available: ${err.message}`));
    return this.bonjour;
  }

  publish(id: string, name: string, port: number): void {
    this.unpublish();
    this.published = this.instance().publish({ name: `${name} (${id.slice(0, 4)})`, type: SERVICE_TYPE, port, txt: { id, v: '1', n: name } });
  }

  unpublish(): void {
    this.published?.stop?.();
    this.published = null;
  }

  /** Calls `onChange` with the current list whenever a session appears or disappears. */
  browse(onChange: (sessions: FoundSession[]) => void): void {
    this.stopBrowsing();
    const found = new Map<string, FoundSession>();
    const emit = () => onChange([...found.values()]);
    const key = (s: Service) => `${s.name}@${s.port}`;
    this.browser = this.instance().find({ type: SERVICE_TYPE }, (s) => {
      const txt = (s.txt ?? {}) as Record<string, string>;
      const addresses = (s.addresses ?? []).filter((a) => !a.includes(':'));
      if (addresses.length === 0 && s.referer?.address) addresses.push(s.referer.address);
      found.set(key(s), { id: txt.id ?? key(s), name: txt.n ?? s.name, host: s.host, addresses, port: s.port });
      emit();
    });
    this.browser.on('down', (s: Service) => {
      found.delete(key(s));
      emit();
    });
  }

  stopBrowsing(): void {
    this.browser?.stop();
    this.browser = null;
  }

  destroy(): void {
    this.stopBrowsing();
    this.unpublish();
    this.bonjour?.destroy();
    this.bonjour = null;
  }
}
