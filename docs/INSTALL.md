# Installing Byte Battle

Byte Battle runs entirely on your own computer. Your code is compiled and run **by the language tools installed on your system**, so you need two things:

1. **The app itself** – one download from the [Releases page](https://github.com/Jannis241/byte-battle/releases/latest).
2. **The languages you want to practise in** – Python, Rust and/or C. You do not need all three: every problem can be solved in any of them, and the app works with whatever is installed.

The app checks what is installed when it starts. Missing languages are shown in red in the top bar and on the **Setup** page (*More → Setup*). The Setup page shows the exact install command for your system, can install some parts with one click, and has a **self-test** button for each language.

- [What you need](#what-you-need)
- [macOS](#macos)
- [Windows](#windows)
- [Linux (Arch, Debian/Ubuntu, Fedora, others)](#linux)
- [First start](#first-start)
- [Playing with someone else over the network](#playing-with-someone-else-over-the-network)
- [Updating and uninstalling](#updating-and-uninstalling)
- [Troubleshooting](#troubleshooting)

---

## What you need

| | Required for | Minimum | Recommended |
| --- | --- | --- | --- |
| **Operating system** | the app | macOS 12, Windows 10 (64-bit), a 64-bit Linux with a desktop | the latest version |
| **Python 3** | solving in Python | 3.9 | 3.12 or newer |
| **Rust** (`rustc`) | solving in Rust | a recent stable release | the latest stable release via rustup |
| **C compiler** (clang or gcc) | solving in C | any recent version | clang |
| **rust-src** (a rustup component) | auto-completion for Rust's standard library | – | install it (one click on the Setup page) |
| **LLDB** (`lldb-dap`) | the debugger for Rust and C | – | only if you want to debug Rust/C |
| **Disk / memory** | the app | ~600 MB disk, 4 GB RAM | 8 GB RAM |

Already included in the app – nothing to install:

- the code editor (with Vim mode),
- auto-completion and error checking for Python (Pyright) and Rust (rust-analyzer),
- the Python debugger,
- all 151 problems, the editorials, the guides and the roadmap.

For C auto-completion, the app uses **clangd**. On macOS and Linux it usually comes with clang. Otherwise the Setup page can download it for you.

---

## macOS

### 1. Install the app

1. Open the [latest release](https://github.com/Jannis241/byte-battle/releases/latest) and download the `.dmg` for your Mac:
   - **Apple silicon** (M1, M2, M3, M4 …): `Byte-Battle-<version>-mac-arm64.dmg`
   - **Intel**: `Byte-Battle-<version>-mac-x64.dmg`

   Not sure? Apple menu → *About This Mac*: “Chip: Apple …” means Apple silicon, “Processor: Intel …” means Intel.
2. Open the `.dmg` and drag **Byte Battle** into **Applications**.
3. **First start.** Byte Battle is not signed with a paid Apple developer certificate, so macOS asks once before opening it:
   - Open *Applications* and double-click **Byte Battle**. macOS says it cannot verify the app – click **Done** (or **Cancel**).
   - Open **System Settings → Privacy & Security**, scroll down to the message about Byte Battle and click **Open Anyway**. Confirm with your password and click **Open**.
   - On macOS 14 and older, right-clicking the app and choosing **Open** also works.

   From then on the app opens normally. If macOS reports that the app is “damaged”, run this once in the Terminal; it removes the download flag:

   ```sh
   xattr -dr com.apple.quarantine "/Applications/Byte Battle.app"
   ```

### 2. Install the languages

**C (and the debugger for Rust and C)** – the Command Line Tools from Apple contain clang, clangd and lldb:

```sh
xcode-select --install
```

**Python** – macOS ships an old Python 3.9 with the Command Line Tools, which works. A current one is better:

```sh
brew install python          # with Homebrew (https://brew.sh)
```

or download the installer from [python.org](https://www.python.org/downloads/macos/).

**Rust** – install rustup, the official installer, and accept the defaults:

```sh
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup component add rust-src      # for auto-completion of the standard library
```

Restart Byte Battle afterwards (it looks for the tools when it starts), or click **Check again** on the Setup page.

---

## Windows

### 1. Install the app

1. Download `Byte-Battle-<version>-windows-x64-setup.exe` from the [latest release](https://github.com/Jannis241/byte-battle/releases/latest).
2. Run it. Windows SmartScreen may say *“Windows protected your PC”* because the installer is not signed with a paid certificate: click **More info → Run anyway**.
3. Follow the installer (you can choose the folder). It creates a Start menu entry and a desktop shortcut.

### 2. Install the languages

Open **PowerShell** or **Terminal** and run the commands you need. `winget` is part of Windows 10/11; if it is missing, install “App Installer” from the Microsoft Store.

**Python**

```powershell
winget install Python.Python.3.12
```

(or the installer from [python.org](https://www.python.org/downloads/windows/) – tick **“Add python.exe to PATH”**).

**Rust** – rustup plus the Microsoft C++ build tools, which Rust uses for linking:

```powershell
winget install Rustlang.Rustup
winget install Microsoft.VisualStudio.2022.BuildTools --override "--quiet --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
rustup component add rust-src
```

**C** – easiest: open Byte Battle, go to **More → Setup** and click **Download llvm-mingw** in the C section. Byte Battle downloads a complete clang toolchain (with clangd) into its own folder; nothing else on your system changes. Alternatively, install LLVM yourself:

```powershell
winget install LLVM.LLVM
```

**Debugger for Rust and C (optional)** – LLVM contains `lldb-dap`:

```powershell
winget install LLVM.LLVM
```

LLDB on Windows needs the Python version it was built with; if the Setup page says lldb-dap “does not start”, install the Python version it names. Debugging **Python** needs nothing extra.

After installing, **close and reopen Byte Battle** (new programs are only found in a new session), or click **Check again** on the Setup page.

### 3. Allow network access (only for playing together)

The first time you host or join a session, Windows asks whether Byte Battle may use the network. Allow it for **private networks**.

---

## Linux

Three packages are offered – pick the one that fits your system:

| File | For |
| --- | --- |
| `Byte-Battle-<version>-linux-x64.pacman` | **Arch Linux**, Manjaro, EndeavourOS |
| `Byte-Battle-<version>-linux-amd64.deb` | **Debian, Ubuntu**, Linux Mint, Pop!_OS |
| `Byte-Battle-<version>-linux-x86_64.AppImage` | **any other distribution** (Fedora, openSUSE, …) – runs without installing |

### Arch Linux

```sh
sudo pacman -U ./Byte-Battle-*-linux-x64.pacman
sudo pacman -S --needed python rustup clang lldb    # languages, C compiler + clangd, debugger
rustup default stable
rustup component add rust-src
```

Start it from your application menu or with `byte-battle`. Uninstall with `sudo pacman -R byte-battle`.

### Debian / Ubuntu

```sh
sudo apt install ./Byte-Battle-*-linux-amd64.deb
sudo apt install python3 clang clangd lldb          # Python, C compiler + clangd, debugger
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup component add rust-src
```

### Fedora and other distributions (AppImage)

```sh
chmod +x Byte-Battle-*-linux-x86_64.AppImage
./Byte-Battle-*-linux-x86_64.AppImage
```

AppImages need **FUSE 2**: on Fedora `sudo dnf install fuse`, on openSUSE `sudo zypper install libfuse2`, on Ubuntu 22.04+ `sudo apt install libfuse2t64` (or `libfuse2`). Languages on Fedora:

```sh
sudo dnf install python3 clang clang-tools-extra lldb
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

**Ubuntu 24.04 and newer:** if the AppImage does not start and the terminal mentions the *sandbox*, Ubuntu blocks Electron's sandbox for unpackaged apps. Use the `.deb` package instead (recommended), or start the AppImage with `--no-sandbox`.

---

## First start

1. Byte Battle opens on the **Problems** page. The top bar shows which languages were found (green = ready).
2. If something is red, open **More → Setup**. For each language it shows:
   - the compiler that was found,
   - the language server for auto-completion,
   - the debugger,
   - an install command for your system, with a *Copy* button,
   - a **Test** button that compiles and runs a tiny program.
3. Pick your default language under **Settings** (top right). There you can also switch to the light theme, change the font size and turn on **Vim mode**.
4. Start learning: click **Continue** in the *Continue learning* card, or open the **Roadmap**. The [user guide](GUIDE.md) explains how the learning features work together.

All your progress is stored locally. The folder is:

- macOS: `~/Library/Application Support/Byte Battle`
- Windows: `%APPDATA%\Byte Battle`
- Linux: `~/.config/Byte Battle`

The progress lives in the database file `byte-battle.db`. *Settings → Export…* writes all of it into a single backup file, which you can import on another computer.

---

## Playing with someone else over the network

*Together* (pair programming, interviews and battles) works between two computers **in the same local network** – no internet and no account needed.

1. Both computers need Byte Battle (they may run different operating systems).
2. One person clicks **Together → Host**. The app shows a 6-digit code, its address and a port.
3. The other person clicks **Together → Join**. Sessions in the network appear automatically; pick one and enter the code. If nothing appears (some networks block discovery), enter the address and port shown on the host's screen.

What the network has to allow:

- **macOS** asks once whether Byte Battle may *find devices on your local network* – click **Allow**. If you clicked *Don't Allow*, change it under *System Settings → Privacy & Security → Local Network*.
- **Windows** asks once about the firewall – allow **private networks**. Make sure Windows treats your Wi-Fi as a *private* network (*Settings → Network & Internet → Wi-Fi → your network → Private*).
- **Linux** firewalls (ufw, firewalld) may block incoming connections. The host listens on a random port shown in the app, and discovery uses mDNS (UDP 5353). With ufw, for example: `sudo ufw allow from 192.168.0.0/16` (adjust to your network), or temporarily `sudo ufw disable` while you play.
- Guest Wi-Fi networks often isolate devices from each other – use a normal home network or a phone hotspot.

The connection is encrypted with a key derived from the code. After five wrong codes the host refuses new attempts for a minute.

> Byte Battle runs code from the shared editor on your machine. Only play with people you trust.

---

## Updating and uninstalling

**Updating:** download the new version from the Releases page and install it over the old one (macOS: replace the app in *Applications*). Your progress is kept – it lives in the data folder, not in the app.

**Uninstalling:**

- **macOS:** move the app to the Trash.
- **Windows:** use *Settings → Apps*.
- **Linux:** `sudo pacman -R byte-battle` / `sudo apt remove byte-battle`, or delete the AppImage.

To remove your progress as well, delete the data folder listed under [First start](#first-start).

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| A language stays red after installing it | Restart Byte Battle. On Windows, sign out and in again if the installer changed `PATH`. The Setup page shows where the app looked. |
| “Python 3.9 or newer” not found on Windows, although Python is installed | Re-run the Python installer, choose *Modify* and enable *Add Python to environment variables*, or install with `winget install Python.Python.3.12`. |
| Rust compiles fail on Windows with `link.exe not found` | Install the Visual Studio Build Tools (command in the Windows section). |
| No auto-completion for Rust's standard library | `rustup component add rust-src` (or the button on the Setup page), then restart. |
| No auto-completion for C | Install clangd (macOS: Command Line Tools; Linux: `clang`/`clangd` package; Windows: the llvm-mingw download on the Setup page). |
| *Debug* is greyed out for Rust or C | Install LLDB (see your system's section). The button's tooltip says what is missing. |
| macOS: “Byte Battle can't be opened” / “is damaged” | See [macOS → First start](#1-install-the-app). |
| Linux AppImage does not start | Install FUSE 2, or use the `.deb` / `.pacman` package. |
| Together: the other computer does not appear | Join by address and port instead; check the firewall notes above; both computers must be on the same network. |
| Everything is slow while a submission runs | Submissions run up to ~40 tests on large inputs. The *Analyze complexity* button runs extra measurements and takes a few seconds. |

Still stuck? Open an issue on [GitHub](https://github.com/Jannis241/byte-battle/issues) and include the Setup page's output.
