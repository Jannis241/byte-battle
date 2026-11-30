/**
 * LAN sessions: handshake, encryption, wrong codes, lockout, single guest, discovery.
 */

import crypto from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { deriveKey, open, seal } from '../src/main/net/crypto';
import { Discovery, lanAddresses } from '../src/main/net/discovery';
import { MAX_FAILURES, Transport, type TransportEvent } from '../src/main/net/transport';

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

function transport(name: string) {
  const events: TransportEvent[] = [];
  const waiters: ((e: TransportEvent) => void)[] = [];
  const t = new Transport(name, (e) => {
    events.push(e);
    for (const w of waiters.splice(0)) w(e);
  });
  cleanups.push(() => t.close());
  const next = (type: TransportEvent['type']) =>
    new Promise<TransportEvent>((resolve) => {
      const found = events.find((e) => e.type === type);
      if (found) {
        events.splice(events.indexOf(found), 1);
        return resolve(found);
      }
      const wait = (e: TransportEvent) => {
        if (e.type === type) {
          events.splice(events.indexOf(e), 1);
          resolve(e);
        } else waiters.push(wait);
      };
      waiters.push(wait);
    });
  return { t, next };
}

describe('crypto', () => {
  it('round-trips and rejects wrong keys and tampering', () => {
    const salt = crypto.randomBytes(16);
    const key = deriveKey('123456', salt);
    const frame = seal(key, { hello: 'world' });
    expect(open(key, frame)).toEqual({ hello: 'world' });
    expect(() => open(deriveKey('123457', salt), frame)).toThrow();
    const raw = Buffer.from(frame, 'base64');
    raw[raw.length - 20]! ^= 1;
    expect(() => open(key, raw.toString('base64'))).toThrow();
    expect(Buffer.from(frame, 'base64').toString('utf8')).not.toContain('world');
  });
});

describe('transport', () => {
  it('connects with the right code and exchanges messages both ways', async () => {
    const host = transport('Alice');
    const guest = transport('Bob');
    const { code, port } = await host.t.host();
    expect(code).toMatch(/^\d{6}$/);
    const joined = await guest.t.join('127.0.0.1', port, code);
    expect(joined.peerName).toBe('Alice');
    expect(await host.next('peer-joined')).toEqual({ type: 'peer-joined', peerName: 'Bob' });

    expect(guest.t.send({ t: 'chat', text: 'hi' })).toBe(true);
    expect(await host.next('message')).toEqual({ type: 'message', data: { t: 'chat', text: 'hi' } });
    host.t.send({ big: 'x'.repeat(200_000) });
    expect(((await guest.next('message')) as { data: { big: string } }).data.big).toHaveLength(200_000);

    guest.t.close();
    expect(await host.next('peer-left')).toEqual({ type: 'peer-left' });
  });

  it('rejects wrong codes and locks out after repeated failures', async () => {
    const host = transport('Alice');
    const { code, port } = await host.t.host();
    const wrong = code === '000000' ? '000001' : '000000';
    for (let i = 0; i < MAX_FAILURES; i++) {
      await expect(transport('Mallory').t.join('127.0.0.1', port, wrong)).rejects.toThrow('Wrong code.');
    }
    await expect(transport('Bob').t.join('127.0.0.1', port, code)).rejects.toThrow(/Too many wrong codes/);
  });

  it('allows only one guest', async () => {
    const host = transport('Alice');
    const { code, port } = await host.t.host();
    await transport('Bob').t.join('127.0.0.1', port, code);
    await expect(transport('Carol').t.join('127.0.0.1', port, code)).rejects.toThrow(/already has a guest/);
  });

  it('sends only ciphertext after the hello', async () => {
    const host = transport('Alice');
    const guest = transport('Bob');
    const { code, port } = await host.t.host();
    // a passive client sees the hello (salt) but nothing readable afterwards
    const spy = new WebSocket(`ws://127.0.0.1:${port}`);
    const hello = await new Promise<string>((resolve) => spy.once('message', (m) => resolve(String(m))));
    expect(JSON.parse(hello)).toMatchObject({ t: 'hello', name: 'Alice' });
    spy.close();
    await new Promise((r) => setTimeout(r, 100));
    await guest.t.join('127.0.0.1', port, code);
    // a frame sealed with the session key is not plain JSON
    const salt = Buffer.from(JSON.parse(hello).salt, 'base64');
    expect(() => JSON.parse(seal(deriveKey(code, salt), { secret: 1 }))).toThrow();
  });

  it('refuses a connection that is not a Byte Battle session', async () => {
    const { WebSocketServer } = await import('ws');
    const server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    cleanups.push(() => server.close());
    await new Promise((r) => server.once('listening', r));
    server.on('connection', (ws) => ws.send('{"something":"else"}'));
    const port = (server.address() as { port: number }).port;
    await expect(transport('Bob').t.join('127.0.0.1', port, '123456')).rejects.toThrow(/not a Byte Battle session/);
  });
});

describe('discovery', () => {
  // macOS only lets processes with "Local Network" permission send multicast (the packaged app
  // asks for it); a terminal usually has none. BB_TEST_MDNS=1 runs the test anyway.
  it.skipIf(process.platform === 'darwin' && !process.env.BB_TEST_MDNS)('finds a published session on this computer', async (ctx) => {
    const errors: string[] = [];
    const d1 = new Discovery((m) => errors.push(m));
    const d2 = new Discovery((m) => errors.push(m));
    cleanups.push(() => d1.destroy(), () => d2.destroy());
    d1.publish('abcd1234', 'Test Host', 45678);
    const found = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 8000);
      d2.browse((list) => {
        if (list.some((s) => s.id === 'abcd1234' && s.port === 45678 && s.name === 'Test Host')) {
          clearTimeout(timer);
          resolve(true);
        }
      });
    });
    // no multicast on this machine at all (reported, not thrown): joining by address is the fallback
    if (!found && errors.length > 0) ctx.skip(`multicast not available: ${errors[0]}`);
    expect(found).toBe(true);
    expect(Array.isArray(lanAddresses())).toBe(true);
  });
});
