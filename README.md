# Byte Battle

**Learn to solve coding problems – in Python, Rust and C – on your own computer.**

Byte Battle is a desktop app for macOS, Windows and Linux. It includes:

- **151 original problems**, arranged in a learning roadmap like NeetCode;
- **a coach** that reads your code, explains why it is too slow or where it goes wrong, and guides you with tips that get more concrete step by step;
- **an editor** with auto-completion, Vim mode and a debugger;
- **battles and pair programming** with a friend in the same network.

Everything runs locally – no account, no cloud.

**[⬇ Download the latest version](https://github.com/Jannis241/byte-battle/releases/latest)** · [Installation guide](docs/INSTALL.md) · [User guide](docs/GUIDE.md)

![The coach explains why a solution is too slow](docs/images/coach.png)

## Download and install

| System | File on the [Releases page](https://github.com/Jannis241/byte-battle/releases/latest) |
| --- | --- |
| macOS, Apple silicon (M1–M4) | `Byte-Battle-<version>-mac-arm64.dmg` |
| macOS, Intel | `Byte-Battle-<version>-mac-x64.dmg` |
| Windows 10/11 (64-bit) | `Byte-Battle-<version>-windows-x64-setup.exe` |
| Arch Linux / Manjaro | `Byte-Battle-<version>-linux-x64.pacman` → `sudo pacman -U ./Byte-Battle-*.pacman` |
| Debian / Ubuntu | `Byte-Battle-<version>-linux-amd64.deb` → `sudo apt install ./Byte-Battle-*.deb` |
| Other Linux | `Byte-Battle-<version>-linux-x86_64.AppImage` → `chmod +x` and run |

The app is not signed with paid certificates, so the first start needs one extra click:

- **macOS:** *System Settings → Privacy & Security → Open Anyway*.
- **Windows:** *More info → Run anyway*.

Step-by-step instructions for every system are in **[docs/INSTALL.md](docs/INSTALL.md)**.

## Requirements

Byte Battle compiles and runs your solutions with the language tools on your computer. Install the languages you want to use – one is enough:

| Language | What to install | macOS | Windows | Arch Linux | Debian / Ubuntu |
| --- | --- | --- | --- | --- | --- |
| **Python** | Python ≥ 3.9 (3.12+ recommended) | `brew install python` | `winget install Python.Python.3.12` | `sudo pacman -S python` | `sudo apt install python3` |
| **Rust** | rustup (stable) + `rust-src` | [rustup.rs](https://rustup.rs) | `winget install Rustlang.Rustup` + VS Build Tools | `sudo pacman -S rustup` | [rustup.rs](https://rustup.rs) |
| **C** | clang or gcc (+ clangd) | `xcode-select --install` | one click on the Setup page (llvm-mingw) | `sudo pacman -S clang` | `sudo apt install clang clangd` |
| Debugger for Rust/C *(optional)* | LLDB (`lldb-dap`) | included in the Command Line Tools | `winget install LLVM.LLVM` | `sudo pacman -S lldb` | `sudo apt install lldb` |

The app checks what is installed. **More → Setup** shows what is missing, gives you the command for your system and tests each language with one click. The editor, auto-completion for Python and Rust, the Python debugger and all problems are already part of the app.

## How it helps you learn

![Roadmap](docs/images/roadmap.png)

- **Roadmap** – 18 topics, from *Arrays & Hashing* to *Advanced Graphs* and *2-D DP*. Each topic builds on the ones before it, and inside a topic the problems go from easy to hard. The app always shows your next step.
- **Guides** – 17 topic guides explain the patterns (sliding window, monotonic stack, Dijkstra, interval DP, …) with small examples, and link the problems that train them.
- **Coach** – reads your current code without running it:
  - estimates your approach's complexity and shows what drives it (*“nested loop, line 4”*);
  - compares it with the target in numbers (*“10¹⁰ steps instead of 10⁵”*);
  - finds hidden costs such as `x in list` or `list.pop(0)` inside loops;
  - explains runtime and compile errors;
  - leads you on with a ladder of tips: its own guiding question → Hint 1 → Hint 2 → Hint 3 → the right editorial approach.
- **Editorials** – every problem has:
  - the intuition;
  - every approach from brute force to optimal, with complexity;
  - common mistakes;
  - reference solutions in all three languages.
- **After a submission**:
  - a wrong answer shows the failing input, and *Use as test case* lets you run it or step through it with the debugger;
  - an accepted solution is compared with the reference solutions, and *Analyze complexity* measures how it scales.
- **Practice tools**:
  - study plans (e.g. *Interview Essentials*, 70 problems);
  - timed mock interviews;
  - a daily challenge with streak;
  - badges, notes, lists and statistics.

![Problems](docs/images/problems.png)

## More features

- **Editor:** Monaco (the editor of VS Code), Vim mode, auto-completion and error checking (Pyright, rust-analyzer, clangd), dark and light theme.
- **Debugger:** breakpoints, stepping, call stack and variables – Python built in, Rust and C via LLDB.
- **Together (LAN):** connect two computers with a 6-digit code over an encrypted connection, then
  - pair program in a shared editor, with the other person's cursor and a chat;
  - run an interview mode, in which the interviewer reveals the hints;
  - or **battle**: countdown, rounds, penalties, live progress, both solutions afterwards, history.
- **Analysis:** runtime and memory compared with the reference solutions, complexity estimated from real measurements, and a statistics page with an activity heatmap.
- **Privacy:** no account, no telemetry, no internet needed. Progress is stored locally and can be exported to one backup file.

![Battle](docs/images/battle.png)

---

## Development

Requirements: Node.js ≥ 22, Rust (rustc + cargo), Python ≥ 3.9 and a C compiler.

```sh
npm install
npm run build:native   # builds the bb-run helper (limits + measurement)
npm run stage:lsp      # downloads rust-analyzer (pinned, SHA-256 verified)
npm run dev            # start the app with hot reload
npm test               # unit, harness round-trip, verdict, checker, coach and problem consistency tests
npm run test:e2e       # builds the app and runs the Playwright end-to-end tests
npm run gen-tests      # regenerate problems/*/tests.json
npm run validate       # full validation of every problem (real runs in all three languages)
npm run typecheck

# installers for the current system (output in dist/)
npm run stage:native   # bb-run for this machine (or: npm run stage:native -- mac-arm64 mac-x64)
npm run dist
```

Environment overrides:

| Variable | Effect |
| --- | --- |
| `BB_PYTHON`, `BB_RUSTC`, `BB_CC` | Force specific tools (e.g. `BB_PYTHON=/usr/bin/python3 npm test` checks the minimum Python version). |
| `BB_KEEP_RUNS=1` | Keeps the temporary run folders. |
| `BB_USER_DATA=<dir>` | Uses a separate data folder. |
| `BB_E2E_EXECUTABLE=<app>` | Runs the end-to-end tests against a packaged app. |
| `BB_LSP_DEBUG=1` | Logs all language server traffic to `<userData>/lsp/<ext>.log`. |
| `BB_DEBUG_LOG=<file>` | Logs all debugger (DAP) traffic. |
| `BB_LLDB_DAP=<path>` | Picks a specific lldb-dap. |

**Two instances on one computer** (to try *Together*):

1. Run `npm run build`.
2. Start `BB_USER_DATA=/tmp/bb-a npm start` and `BB_USER_DATA=/tmp/bb-b npm start`.
3. Host in one instance. Join in the other with address `127.0.0.1`, the port shown under the code, and the code.

### CI and releases

- **CI** (every push): type check, unit tests, problem validation and end-to-end tests on Windows and Linux.
- **Build installers** (manual, or on a tag `v*`):
  - builds the dmg files (macOS arm64 + x64), the NSIS installer (Windows), and AppImage, deb and pacman (Linux);
  - installs the pacman package in an Arch Linux container;
  - runs the end-to-end tests against each packaged app;
  - for a tag, publishes everything as a **GitHub release**.

To release: set the version in `package.json`, then `git tag v<version> && git push origin v<version>`.

### Layout

```
native/bb-run/      Rust helper: runs a program with time/memory/output limits, reports usage as JSON
src/core/           problem format, type system, code generators, encoders, runner, judging
  codegen/          starter code and test harness per language
  coach/            the coach: static scan of solutions, complexity estimate, feedback and tips
src/main/           Electron main process: problem store, judge, SQLite store, IPC
  lsp/              language server bridge
  net/              LAN sessions: encrypted WebSocket transport, mDNS discovery
  setup/            setup assistant (downloads, self-test)
src/preload/        bridge between main process and UI
src/renderer/       React UI (problem list, problem page, Monaco editor)
  src/collab/       session state, shared editor (Yjs), chat, battle bar
src/shared/         types and helpers shared by main process and UI
tools/              gen-tests, validate, coach-calibrate, stage-native, make-icon
content/            roadmap (roadmap.json), study plans (plans/*.json) and topic guides (learn/*.md)
docs/               installation guide, user guide, release notes, screenshots
tests/              vitest suites
e2e/                Playwright end-to-end tests
problems/           one folder per problem (see PLAN.md, section 4)
```

### Adding a problem

1. Create `problems/<id>-<slug>/` with `problem.json`, `description.md`, `editorial.md` (Intuition, Approaches with **Complexity**, Common mistakes), `generator.ts` and `solutions/{optimal.py,optimal.rs,optimal.c,brute.py}` (plus `checker.ts` for problems with several correct answers).
2. `npm run gen-tests -- <slug>`
3. `npm run validate -- <slug>` – the problem only ships when every check passes.
4. Add it to a topic in `content/roadmap.json`, and to the topic's guide in `content/learn/`.
