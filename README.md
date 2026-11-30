# Byte Battle

Coding practice and battle app for macOS, Windows and Linux – Python, Rust and C. See [PLAN.md](PLAN.md) for the full plan.

## Status

Phase 7: desktop app with problem list, problem page, Monaco editor (Vim mode, IntelliSense via Pyright / rust-analyzer / clangd), run and submit, submissions, drafts, settings and a setup assistant. **151 original problems** in a **learning roadmap** modelled on NeetCode: 18 topics from Arrays & Hashing to Math & Geometry, each with prerequisites, a topic guide and its problems from easy to hard; the roadmap page shows progress and the next recommended problem, and the problem page leads to the next problem of the topic. Every problem has three hints that build on each other, an editorial (intuition, approaches from brute force to optimal with complexity, common mistakes) and readable reference solutions in Python, Rust and C. **Together** (LAN): host/join with a 6-digit code (sessions are found automatically via Bonjour/mDNS or joined by address), encrypted connection, chat, a shared editor with the partner's cursor, shared run results, interview mode, and battles (countdown, time limit, rounds, penalties, live progress, both solutions afterwards, history). **Analysis:** runtime and memory of each accepted submission next to the reference solutions (measured on this computer), estimated time and memory complexity from runs at growing input sizes, and a statistics page (solved by difficulty, acceptance, streak, activity heatmap, topics, languages). **Premium:** 4 study plans (Interview Essentials with 70 problems, Dynamic Programming, Graphs and Trees, Quick Start) and 17 topic guides, mock interviews, a daily challenge with streak calendar, badges, favorites and own lists, notes per problem, a playground for whole programs with stdin, and backup export/import. **Debugger:** breakpoints (click left of a line number), continue / step over / step into / step out, call stack, variables (expandable), program output and the verdict for the selected test case – Python through Byte Battle's own tracer, Rust and C through LLDB (lldb-dap). **Installers:** `.dmg` (macOS), `.exe` (Windows), AppImage / `.deb` / `.pacman` (Linux), built by the *Build installers* workflow.

### Trying "Together" on one computer

Start two instances with separate data folders, e.g. `BB_USER_DATA=/tmp/bb-a npm start` and `BB_USER_DATA=/tmp/bb-b npm start` (after `npm run build`). Host in one, then join in the other with address `127.0.0.1`, the port shown under the code and the code.

## Requirements (development)

- Node.js ≥ 22
- Rust (rustc + cargo), Python ≥ 3.9, a C compiler (clang or gcc)

## Commands

```sh
npm install
npm run build:native   # builds the bb-run helper (limits + measurement)
npm run stage:lsp      # downloads rust-analyzer (pinned, SHA-256 verified)
npm run dev            # start the app with hot reload
npm test               # unit, harness round-trip, verdict, checker and problem consistency tests
npm run test:e2e       # builds the app and runs the Playwright end-to-end tests
npm run gen-tests      # regenerate problems/*/tests.json
npm run validate       # full validation of every problem (real runs in all three languages)
npm run typecheck

# installers for the current system (output in dist/)
npm run stage:native   # bb-run for this machine (or: npm run stage:native -- mac-arm64 mac-x64)
npm run dist
```

Environment overrides: `BB_PYTHON`, `BB_RUSTC`, `BB_CC` force specific tools (e.g. `BB_PYTHON=/usr/bin/python3 npm test` checks the minimum Python version). `BB_KEEP_RUNS=1` keeps temporary run folders, `BB_USER_DATA=<dir>` uses a separate data folder, `BB_E2E_EXECUTABLE=<app>` runs the end-to-end tests against a packaged app, `BB_LSP_DEBUG=1` logs all language server traffic to `<userData>/lsp/<ext>.log`, `BB_DEBUG_LOG=<file>` logs all debugger (DAP) traffic, `BB_LLDB_DAP=<path>` picks a specific lldb-dap.

## CI

- **CI** (every push): type check, unit tests, problem validation and end-to-end tests on Windows and Linux.
- **Build installers** (manual or tag `v*`): dmg (macOS arm64 + x64), NSIS installer (Windows), AppImage, deb and pacman (Linux, pacman for Arch); the end-to-end tests run against each packaged app.

## Layout

```
native/bb-run/      Rust helper: runs a program with time/memory/output limits, reports usage as JSON
src/core/           problem format, type system, code generators, encoders, runner, judging
  codegen/          starter code and test harness per language
src/main/           Electron main process: problem store, judge, SQLite store, IPC
  lsp/              language server bridge
  net/              LAN sessions: encrypted WebSocket transport, mDNS discovery
  setup/            setup assistant (downloads, self-test)
src/preload/        bridge between main process and UI
src/renderer/       React UI (problem list, problem page, Monaco editor)
  src/collab/       session state, shared editor (Yjs), chat, battle bar
src/shared/         types and helpers shared by main process and UI
tools/              gen-tests, validate, stage-native, make-icon
content/            study plans (plans/*.json) and topic guides (learn/*.md)
tests/              vitest suites
e2e/                Playwright end-to-end tests
problems/           one folder per problem (see PLAN.md, section 4)
```

## Adding a problem

1. Create `problems/<id>-<slug>/` with `problem.json`, `description.md`, `editorial.md`, `generator.ts` and `solutions/{optimal.py,optimal.rs,optimal.c,brute.py}` (plus `checker.ts` for problems with several correct answers).
2. `npm run gen-tests -- <slug>`
3. `npm run validate -- <slug>` – the problem only ships when every check passes.
