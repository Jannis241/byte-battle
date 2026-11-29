import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { linuxFamily } from '../src/main/setup';
import { extractZip, listZip } from '../src/main/setup/zip';

interface Entry {
  name: string;
  data?: string;
  deflate?: boolean;
  mode?: number;
}

/** Writes a small ZIP file (enough to exercise the extractor). */
function makeZip(entries: Entry[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const e of entries) {
    const raw = Buffer.from(e.data ?? '');
    const body = e.deflate ? zlib.deflateRawSync(raw) : raw;
    const name = Buffer.from(e.name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(e.deflate ? 8 : 0, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, body);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(e.mode !== undefined ? 3 << 8 : 0, 4);
    central.writeUInt16LE(e.deflate ? 8 : 0, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(((e.mode ?? 0) << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

function tmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bb-zip-'));
}

describe('zip extractor', () => {
  it('extracts stored and deflated files, folders and permissions', () => {
    const zip = makeZip([
      { name: 'tool/', mode: 0o040755 },
      { name: 'tool/bin/run', data: '#!/bin/sh\necho hi\n', mode: 0o100755 },
      { name: 'tool/README.txt', data: 'x'.repeat(5000), deflate: true, mode: 0o100644 },
    ]);
    expect(listZip(zip).map((e) => e.name)).toEqual(['tool/', 'tool/bin/run', 'tool/README.txt']);
    const dest = tmpDir();
    extractZip(zip, dest);
    expect(fs.readFileSync(path.join(dest, 'tool', 'README.txt'), 'utf8')).toBe('x'.repeat(5000));
    if (process.platform !== 'win32') {
      expect(fs.statSync(path.join(dest, 'tool', 'bin', 'run')).mode & 0o777).toBe(0o755);
    }
  });

  it('refuses entries that escape the target folder (zip slip)', () => {
    const dest = tmpDir();
    expect(() => extractZip(makeZip([{ name: 'ok.txt', data: '1' }, { name: '../evil.txt', data: 'x' }]), dest)).toThrow(/unsafe path/);
    expect(() => extractZip(makeZip([{ name: '/etc/evil', data: 'x' }]), dest)).toThrow(/unsafe path/);
    // nothing was written
    expect(fs.readdirSync(dest)).toEqual([]);
    expect(fs.existsSync(path.join(path.dirname(dest), 'evil.txt'))).toBe(false);
  });

  it('refuses symlinks pointing outside', () => {
    if (process.platform === 'win32') return;
    const dest = tmpDir();
    expect(() => extractZip(makeZip([{ name: 'link', data: '../../outside', mode: 0o120777 }]), dest)).toThrow(/unsafe symlink/);
    extractZip(makeZip([{ name: 'a/target.txt', data: 't' }, { name: 'a/link', data: 'target.txt', mode: 0o120777 }]), dest);
    expect(fs.readFileSync(path.join(dest, 'a', 'link'), 'utf8')).toBe('t');
  });

  it('rejects files that are not ZIP archives', () => {
    expect(() => listZip(Buffer.from('definitely not a zip file'))).toThrow(/not a ZIP file/);
  });
});

describe('linux distributions', () => {
  it('recognises families from /etc/os-release', () => {
    expect(linuxFamily('NAME="Arch Linux"\nID=arch\n')).toBe('arch');
    expect(linuxFamily('ID=endeavouros\nID_LIKE=arch\n')).toBe('arch');
    expect(linuxFamily('ID="manjaro"\nID_LIKE="arch"\n')).toBe('arch');
    expect(linuxFamily('ID=ubuntu\nID_LIKE=debian\n')).toBe('debian');
    expect(linuxFamily('ID=fedora\n')).toBe('fedora');
    expect(linuxFamily('ID="opensuse-tumbleweed"\nID_LIKE="opensuse suse"\n')).toBe('suse');
    expect(linuxFamily('ID=nixos\n')).toBe('other');
  });
});
