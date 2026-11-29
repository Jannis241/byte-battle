// Downloads rust-analyzer (pinned version, verified by SHA-256) and stages it at
// build/lsp/<os>-<arch>/ where the app and electron-builder pick it up.
//
//   node tools/stage-lsp.mjs                 # the current machine
//   node tools/stage-lsp.mjs win-x64 linux-x64
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = '2026-11-23';
const ASSETS = {
  'mac-arm64': { file: 'rust-analyzer-aarch64-apple-darwin.gz', sha256: '9d996784c9bc811642edd9d993c8c85e12c7111463a8e426d5e74c27da1bc0a5' },
  'mac-x64': { file: 'rust-analyzer-x86_64-apple-darwin.gz', sha256: '4673e51749f937567b77813ef12621b6e11e6ba9c1b591c58f8a98fbbc9f5bac' },
  'win-x64': { file: 'rust-analyzer-x86_64-pc-windows-msvc.zip', sha256: '6d0c3835155bb1fbee9d93d1eca4270251e08cb9a4621dbcadaf7450a6a4add2' },
  'linux-x64': { file: 'rust-analyzer-x86_64-unknown-linux-gnu.gz', sha256: '99748126069cc1360e2729e45ae7b563a2b885def41c0d600de8e5977a7adf13' },
};

function current() {
  const os = { darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform];
  return `${os}-${process.arch}`;
}

async function download(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const targets = process.argv.length > 2 ? process.argv.slice(2) : [current()];
for (const target of targets) {
  const asset = ASSETS[target];
  if (!asset) {
    console.error(`unknown target ${target} (known: ${Object.keys(ASSETS).join(', ')})`);
    process.exit(2);
  }
  const dest = path.join(root, 'build', 'lsp', target);
  const exe = target.startsWith('win') ? 'rust-analyzer.exe' : 'rust-analyzer';
  const stamp = path.join(dest, '.version');
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === `${VERSION} ${asset.sha256}` && fs.existsSync(path.join(dest, exe))) {
    console.log(`rust-analyzer ${VERSION} for ${target} already staged`);
    continue;
  }
  const url = `https://github.com/rust-lang/rust-analyzer/releases/download/${VERSION}/${asset.file}`;
  console.log(`downloading ${url}`);
  const data = await download(url);
  const digest = createHash('sha256').update(data).digest('hex');
  if (digest !== asset.sha256) throw new Error(`SHA-256 mismatch for ${asset.file}: got ${digest}`);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  if (asset.file.endsWith('.gz')) {
    fs.writeFileSync(path.join(dest, exe), zlib.gunzipSync(data));
  } else {
    const zip = path.join(dest, asset.file);
    fs.writeFileSync(zip, data);
    execFileSync('tar', ['-xf', zip, '-C', dest]); // bsdtar (macOS, Windows 10+) reads zip files
    fs.rmSync(zip);
    if (!fs.existsSync(path.join(dest, exe))) throw new Error(`${exe} not found in ${asset.file}`);
  }
  fs.chmodSync(path.join(dest, exe), 0o755);
  fs.writeFileSync(stamp, `${VERSION} ${asset.sha256}`);
  console.log(`staged ${path.relative(root, path.join(dest, exe))}`);
}
