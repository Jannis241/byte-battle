/**
 * Encrypted two-person connection over the LAN (WebSocket). No Electron dependency.
 *
 * Handshake:
 *   host  -> guest  {t:'hello', v, salt, name}                       (plain)
 *   guest -> host   seal({t:'join', v, name})                        (key from the code)
 *   host  -> guest  seal({t:'welcome', name}) | {t:'reject', reason} (plain reject)
 * Afterwards both sides exchange seal({t:'msg', data}).
 * A wrong code fails to decrypt; after MAX_FAILURES wrong attempts the host
 * refuses new connections for LOCKOUT_MS. Only one guest at a time.
 */

import crypto from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { WebSocket, WebSocketServer } from 'ws';
import { deriveKey, newJoinCode, open, seal } from './crypto';

export const PROTOCOL_VERSION = 1;
export const MAX_FAILURES = 5;
export const LOCKOUT_MS = 60_000;
const HANDSHAKE_TIMEOUT_MS = 10_000;
const MAX_FRAME_BYTES = 16 * 1024 * 1024;

export type TransportEvent =
  | { type: 'peer-joined'; peerName: string }
  | { type: 'message'; data: unknown }
  | { type: 'peer-left' }
  | { type: 'error'; message: string };

export interface HostInfo {
  code: string;
  port: number;
}

function parse(raw: unknown): unknown {
  try {
    return JSON.parse(String(raw));
  } catch {
    return undefined;
  }
}

/** One side of a session (host or guest). */
export class Transport {
  private server: WebSocketServer | null = null;
  private socket: WebSocket | null = null;
  private key: Buffer | null = null;
  private failures = 0;
  private lockedUntil = 0;
  private closed = false;

  constructor(
    private readonly name: string,
    private readonly onEvent: (e: TransportEvent) => void,
  ) {}

  get connected(): boolean {
    return this.socket !== null && this.key !== null && this.socket.readyState === WebSocket.OPEN;
  }

  // host ------------------------------------------------------------------------

  async host(port = 0, code = newJoinCode()): Promise<HostInfo> {
    const salt = crypto.randomBytes(16);
    const key = deriveKey(code, salt);
    const server = new WebSocketServer({ port, host: '0.0.0.0', maxPayload: MAX_FRAME_BYTES });
    this.server = server;
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    server.on('connection', (ws) => {
      const reject = (reason: string) => {
        ws.send(JSON.stringify({ t: 'reject', reason }));
        ws.close();
      };
      if (Date.now() < this.lockedUntil) return reject('Too many wrong codes – try again in a minute.');
      if (this.socket) return reject('The session already has a guest.');
      ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, salt: salt.toString('base64'), name: this.name }));
      const timer = setTimeout(() => ws.close(), HANDSHAKE_TIMEOUT_MS);
      ws.once('message', (raw) => {
        clearTimeout(timer);
        let join: { t?: string; v?: number; name?: string };
        try {
          join = open(key, String(raw)) as typeof join;
        } catch {
          this.failures++;
          if (this.failures >= MAX_FAILURES) {
            this.failures = 0;
            this.lockedUntil = Date.now() + LOCKOUT_MS;
          }
          return reject('Wrong code.');
        }
        if (join.t !== 'join' || typeof join.name !== 'string') return reject('Unexpected message.');
        if (join.v !== PROTOCOL_VERSION) return reject('The other Byte Battle has a different version.');
        if (this.socket) return reject('The session already has a guest.');
        this.failures = 0;
        this.attach(ws, key);
        ws.send(seal(key, { t: 'welcome', name: this.name }));
        this.onEvent({ type: 'peer-joined', peerName: join.name.slice(0, 40) });
      });
    });
    return { code, port: (server.address() as AddressInfo).port };
  }

  // guest -----------------------------------------------------------------------

  join(address: string, port: number, code: string): Promise<{ peerName: string }> {
    return new Promise((resolve, reject) => {
      const host = address.includes(':') ? `[${address}]` : address;
      const ws = new WebSocket(`ws://${host}:${port}`, { maxPayload: MAX_FRAME_BYTES, handshakeTimeout: HANDSHAKE_TIMEOUT_MS });
      let key: Buffer | null = null;
      let settled = false;
      const fail = (message: string) => {
        if (settled) return;
        settled = true;
        ws.close();
        reject(new Error(message));
      };
      const timer = setTimeout(() => fail('The other computer did not answer.'), HANDSHAKE_TIMEOUT_MS * 2);
      ws.on('error', (e) => fail(`Could not connect: ${e.message}`));
      ws.on('close', () => fail('The connection was closed.'));
      ws.on('message', (raw) => {
        if (settled) return;
        const plain = parse(raw) as { t?: string; v?: number; salt?: string; reason?: string } | undefined;
        if (plain?.t === 'reject') return fail(plain.reason ?? 'Rejected.');
        if (!key) {
          if (plain?.t !== 'hello' || typeof plain.salt !== 'string') return fail('This is not a Byte Battle session.');
          if (plain.v !== PROTOCOL_VERSION) return fail('The other Byte Battle has a different version.');
          key = deriveKey(code, Buffer.from(plain.salt, 'base64'));
          ws.send(seal(key, { t: 'join', v: PROTOCOL_VERSION, name: this.name }));
          return;
        }
        let welcome: { t?: string; name?: string };
        try {
          welcome = open(key, String(raw)) as typeof welcome;
        } catch {
          return fail('Wrong code.');
        }
        if (welcome.t !== 'welcome') return fail('Unexpected answer.');
        settled = true;
        clearTimeout(timer);
        ws.removeAllListeners('close');
        ws.removeAllListeners('error');
        ws.removeAllListeners('message');
        this.attach(ws, key);
        resolve({ peerName: String(welcome.name ?? 'Host').slice(0, 40) });
      });
    });
  }

  // both ------------------------------------------------------------------------

  private attach(ws: WebSocket, key: Buffer): void {
    this.socket = ws;
    this.key = key;
    ws.on('message', (raw) => {
      let frame: { t?: string; data?: unknown };
      try {
        frame = open(key, String(raw)) as typeof frame;
      } catch {
        this.onEvent({ type: 'error', message: 'Received a damaged message.' });
        return;
      }
      if (frame.t === 'msg') this.onEvent({ type: 'message', data: frame.data });
    });
    ws.on('close', () => {
      if (this.socket !== ws) return;
      this.socket = null;
      this.key = null;
      if (!this.closed) this.onEvent({ type: 'peer-left' });
    });
    ws.on('error', () => {
      // followed by 'close'
    });
  }

  send(data: unknown): boolean {
    if (!this.connected) return false;
    this.socket!.send(seal(this.key!, { t: 'msg', data }));
    return true;
  }

  close(): void {
    this.closed = true;
    this.socket?.close();
    this.socket = null;
    this.key = null;
    if (this.server) {
      for (const c of this.server.clients) c.terminate();
      this.server.close();
      this.server = null;
    }
  }
}
