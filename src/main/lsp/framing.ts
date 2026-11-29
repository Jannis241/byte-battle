/** LSP base protocol over a byte stream: "Content-Length: n\r\n\r\n" + n bytes of JSON. */

import type { Readable, Writable } from 'node:stream';
import type { LspMessage } from './proxy';

const SEPARATOR = Buffer.from('\r\n\r\n');

export function readMessages(stream: Readable, onMessage: (msg: LspMessage) => void, onError?: (e: Error) => void): void {
  let buffer: Buffer = Buffer.alloc(0);
  stream.on('data', (chunk: Buffer) => {
    buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);
    for (;;) {
      const sep = buffer.indexOf(SEPARATOR);
      if (sep < 0) return;
      const header = buffer.subarray(0, sep).toString('ascii');
      const m = /Content-Length:\s*(\d+)/i.exec(header);
      if (!m) {
        onError?.(new Error(`invalid LSP header: ${header}`));
        buffer = buffer.subarray(sep + SEPARATOR.length);
        continue;
      }
      const length = Number(m[1]);
      const start = sep + SEPARATOR.length;
      if (buffer.length < start + length) return;
      const body = buffer.subarray(start, start + length).toString('utf8');
      buffer = buffer.subarray(start + length);
      try {
        onMessage(JSON.parse(body) as LspMessage);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  });
}

export function writeMessage(stream: Writable, msg: LspMessage): void {
  const body = Buffer.from(JSON.stringify(msg), 'utf8');
  stream.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii'), body]));
}
