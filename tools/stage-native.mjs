// Builds the bb-run helper for one or more targets and stages it at
// build/bin/<os>-<arch>/ where electron-builder picks it up (see electron-builder.yml).
//
//   node tools/stage-native.mjs                 # the current machine
//   node tools/stage-native.mjs mac-x64 mac-arm64
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = path.join(root, 'native', 'bb-run', 'Cargo.toml');

const TRIPLES = {
  'mac-arm64': 'aarch64-apple-darwin',
  'mac-x64': 'x86_64-apple-darwin',
  'win-x64': 'x86_64-pc-windows-msvc',
  'linux-x64': 'x86_64-unknown-linux-gnu',
  'linux-arm64': 'aarch64-unknown-linux-gnu',
};

function current() {
  const os = { darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform];
  return `${os}-${process.arch}`;
}

const targets = process.argv.length > 2 ? process.argv.slice(2) : [current()];
for (const target of targets) {
  const triple = TRIPLES[target];
  if (!triple) {
    console.error(`unknown target ${target} (known: ${Object.keys(TRIPLES).join(', ')})`);
    process.exit(2);
  }
  console.log(`building bb-run for ${target} (${triple})`);
  execFileSync('cargo', ['build', '--release', '--target', triple, '--manifest-path', manifest], { stdio: 'inherit' });
  const exe = target.startsWith('win') ? 'bb-run.exe' : 'bb-run';
  const built = path.join(root, 'native', 'bb-run', 'target', triple, 'release', exe);
  const dest = path.join(root, 'build', 'bin', target);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.copyFileSync(built, path.join(dest, exe));
  fs.chmodSync(path.join(dest, exe), 0o755);
  console.log(`staged ${path.relative(root, path.join(dest, exe))}`);
}
