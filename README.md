# Byte Battle

Coding practice and battle app for macOS, Windows and Linux – Python, Rust and C. See [PLAN.md](PLAN.md) for the full plan.

## Status

Phase 0 (foundation) – problem format, code generators, runner, validator, pilot problems. The desktop app follows in phase 1.

## Requirements (development)

- Node.js ≥ 22
- Rust (rustc + cargo), Python ≥ 3.9, a C compiler (clang or gcc)

## Commands

```sh
npm install
npm run build:native   # builds the bb-run helper (limits + measurement)
npm test               # unit, harness round-trip, verdict and problem consistency tests
npm run gen-tests      # regenerate problems/*/tests.json
npm run validate       # full validation of every problem (real runs in all three languages)
npm run typecheck
```

Environment overrides: `BB_PYTHON`, `BB_RUSTC`, `BB_CC` force specific tools (e.g. `BB_PYTHON=/usr/bin/python3 npm test` checks the minimum Python version). `BB_KEEP_RUNS=1` keeps temporary run folders for debugging.

## Layout

```
native/bb-run/      Rust helper: runs a program with time/memory/output limits, reports usage as JSON
src/core/           problem format, type system, code generators, encoders, runner, judging
  codegen/          starter code and test harness per language
tools/              gen-tests and validate CLIs
tests/              vitest suites
problems/           one folder per problem (see PLAN.md, section 4)
```

## Adding a problem

1. Create `problems/<id>-<slug>/` with `problem.json`, `description.md`, `editorial.md`, `generator.ts` and `solutions/{optimal.py,optimal.rs,optimal.c,brute.py}`.
2. `npm run gen-tests -- <slug>`
3. `npm run validate -- <slug>` – the problem only ships when every check passes.
