/**
 * Minimal ZIP extractor (stored and deflate entries, ZIP64, unix permissions and
 * symlinks). No external tools: `unzip` is not installed everywhere and GNU tar
 * cannot read ZIP files. Entries that would escape the target folder are rejected.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const EOCD = 0x06054b50;
const ZIP64_LOCATOR = 0x07064b50;
const ZIP64_EOCD = 0x06064b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

export interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  localOffset: number;
  /** unix mode (0 when the archive was made on another system) */
  mode: number;
}

function findEocd(buf: Buffer): number {
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) if (buf.readUInt32LE(i) === EOCD) return i;
  throw new Error('not a ZIP file (end of central directory not found)');
}

function big(buf: Buffer, offset: number): number {
  const v = buf.readBigUInt64LE(offset);
  if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('ZIP entry too large');
  return Number(v);
}

export function listZip(buf: Buffer): ZipEntry[] {
  const eocd = findEocd(buf);
  let count = buf.readUInt16LE(eocd + 10);
  let cdOffset = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || cdOffset === 0xffffffff) {
    const loc = eocd - 20;
    if (loc < 0 || buf.readUInt32LE(loc) !== ZIP64_LOCATOR) throw new Error('ZIP64 locator missing');
    const z = big(buf, loc + 8);
    if (buf.readUInt32LE(z) !== ZIP64_EOCD) throw new Error('ZIP64 end of central directory missing');
    count = big(buf, z + 32);
    cdOffset = big(buf, z + 48);
  }
  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== CENTRAL) throw new Error('corrupt central directory');
    const madeBy = buf.readUInt16LE(p + 4) >> 8;
    const method = buf.readUInt16LE(p + 10);
    let compressedSize = buf.readUInt32LE(p + 20);
    let size = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const external = buf.readUInt32LE(p + 38);
    let localOffset = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    // ZIP64 extra field: only the values that are 0xFFFFFFFF are present, in this order
    let e = p + 46 + nameLen;
    const extraEnd = e + extraLen;
    while (e + 4 <= extraEnd) {
      const id = buf.readUInt16LE(e);
      const len = buf.readUInt16LE(e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (size === 0xffffffff) {
          size = big(buf, q);
          q += 8;
        }
        if (compressedSize === 0xffffffff) {
          compressedSize = big(buf, q);
          q += 8;
        }
        if (localOffset === 0xffffffff) localOffset = big(buf, q);
      }
      e += 4 + len;
    }
    entries.push({ name, method, compressedSize, size, localOffset, mode: madeBy === 3 ? external >>> 16 : 0 });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function entryData(buf: Buffer, e: ZipEntry): Buffer {
  if (buf.readUInt32LE(e.localOffset) !== LOCAL) throw new Error(`corrupt local header for ${e.name}`);
  const start = e.localOffset + 30 + buf.readUInt16LE(e.localOffset + 26) + buf.readUInt16LE(e.localOffset + 28);
  const raw = buf.subarray(start, start + e.compressedSize);
  if (e.method === 0) return raw;
  if (e.method === 8) return zlib.inflateRawSync(raw);
  throw new Error(`unsupported compression method ${e.method} for ${e.name}`);
}

/** Extracts every entry below `dest`. Throws before writing anything if an entry path is unsafe. */
export function extractZip(buf: Buffer, dest: string): void {
  const root = path.resolve(dest);
  const entries = listZip(buf);
  const targets = entries.map((e) => {
    const target = path.resolve(root, e.name);
    if (path.isAbsolute(e.name) || /^[a-zA-Z]:/.test(e.name) || (target !== root && !target.startsWith(root + path.sep))) {
      throw new Error(`unsafe path in ZIP file: ${e.name}`);
    }
    return target;
  });
  fs.mkdirSync(root, { recursive: true });
  entries.forEach((e, i) => {
    const target = targets[i]!;
    const type = e.mode & 0o170000;
    if (e.name.endsWith('/') || type === 0o040000) {
      fs.mkdirSync(target, { recursive: true });
      return;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const data = entryData(buf, e);
    if (data.length !== e.size) throw new Error(`size mismatch for ${e.name}`);
    if (type === 0o120000 && process.platform !== 'win32') {
      const linkTarget = data.toString('utf8');
      const resolved = path.resolve(path.dirname(target), linkTarget);
      if (path.isAbsolute(linkTarget) || !(resolved === root || resolved.startsWith(root + path.sep))) {
        throw new Error(`unsafe symlink in ZIP file: ${e.name} -> ${linkTarget}`);
      }
      fs.rmSync(target, { force: true });
      fs.symlinkSync(linkTarget, target);
      return;
    }
    fs.writeFileSync(target, data);
    if (e.mode & 0o777 && process.platform !== 'win32') fs.chmodSync(target, e.mode & 0o777);
  });
}
