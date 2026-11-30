/** The LAN session of this app: one transport (host or guest) plus discovery. No Electron dependency. */

import crypto from 'node:crypto';
import type { FoundSession, SessionEvent, SessionState } from '../../shared/api';
import { Discovery, lanAddresses } from './discovery';
import { Transport } from './transport';

export class SessionManager {
  private transport: Transport | null = null;
  private state: SessionState = { status: 'idle' };
  private readonly discovery: Discovery;
  private discovering = false;

  constructor(
    private readonly displayName: () => string,
    private readonly emit: (e: SessionEvent) => void,
  ) {
    let reported = false;
    this.discovery = new Discovery((message) => {
      // multicast errors repeat with every query; one notice is enough
      if (reported) return;
      reported = true;
      this.emit({ type: 'discovery-unavailable', message });
    });
  }

  getState(): SessionState {
    return this.state;
  }

  private setState(state: SessionState): void {
    this.state = state;
    this.emit({ type: 'state', state });
  }

  async host(): Promise<SessionState> {
    this.leave();
    const id = crypto.randomBytes(8).toString('hex');
    let hostInfo: { code: string; port: number } | null = null;
    const t = new Transport(this.displayName(), (e) => {
      if (this.transport !== t || !hostInfo) return;
      const waiting: SessionState = { status: 'hosting', code: hostInfo.code, port: hostInfo.port, addresses: lanAddresses() };
      if (e.type === 'peer-joined') {
        this.setState({ status: 'connected', role: 'host', peerName: e.peerName, code: hostInfo.code, port: hostInfo.port, addresses: waiting.addresses });
      } else if (e.type === 'peer-left') {
        this.setState(waiting); // keep the session open for a reconnect
      } else if (e.type === 'message') {
        this.emit({ type: 'message', data: e.data });
      } else {
        this.emit({ type: 'error', message: e.message });
      }
    });
    this.transport = t;
    hostInfo = await t.host();
    this.discovery.publish(id, this.displayName(), hostInfo.port);
    this.setState({ status: 'hosting', code: hostInfo.code, port: hostInfo.port, addresses: lanAddresses() });
    return this.state;
  }

  async join(address: string, port: number, code: string): Promise<SessionState> {
    this.leave();
    const t = new Transport(this.displayName(), (e) => {
      if (this.transport !== t) return;
      if (e.type === 'message') this.emit({ type: 'message', data: e.data });
      else if (e.type === 'peer-left') {
        this.transport = null;
        this.setState({ status: 'idle' });
        this.emit({ type: 'error', message: 'The connection to the host was lost.' });
      } else if (e.type === 'error') this.emit({ type: 'error', message: e.message });
    });
    this.transport = t;
    try {
      const { peerName } = await t.join(address, port, code);
      this.setState({ status: 'connected', role: 'guest', peerName });
    } catch (e) {
      this.transport = null;
      t.close();
      throw e;
    }
    return this.state;
  }

  leave(): void {
    this.discovery.unpublish();
    this.transport?.close();
    this.transport = null;
    if (this.state.status !== 'idle') this.setState({ status: 'idle' });
  }

  send(data: unknown): boolean {
    return this.transport?.send(data) ?? false;
  }

  discover(on: boolean): void {
    if (on && !this.discovering) {
      this.discovering = true;
      this.discovery.browse((sessions: FoundSession[]) => this.emit({ type: 'found', sessions }));
    } else if (!on && this.discovering) {
      this.discovering = false;
      this.discovery.stopBrowsing();
    }
  }

  destroy(): void {
    this.leave();
    this.discovery.destroy();
  }
}
