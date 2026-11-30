/**
 * Encryption for LAN sessions: the 6-digit join code is stretched with scrypt
 * (salt chosen by the host) into an AES-256-GCM key. Every frame carries its own
 * random IV; GCM authenticates it, so tampered or foreign frames are rejected.
 */

import crypto from 'node:crypto';

export const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Deliberately expensive: makes trying codes offline (from a captured frame) slow. */
export function deriveKey(code: string, salt: Buffer): Buffer {
  return crypto.scryptSync(code, salt, KEY_BYTES, { N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}

export function seal(key: Buffer, value: unknown): string {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, body, cipher.getAuthTag()]).toString('base64');
}

/** Throws when the frame was not made with this key or was changed. */
export function open(key: Buffer, frame: string): unknown {
  const raw = Buffer.from(frame, 'base64');
  if (raw.length < IV_BYTES + TAG_BYTES) throw new Error('frame too short');
  const iv = raw.subarray(0, IV_BYTES);
  const tag = raw.subarray(raw.length - TAG_BYTES);
  const body = raw.subarray(IV_BYTES, raw.length - TAG_BYTES);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const text = Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  return JSON.parse(text);
}

export function newJoinCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}
