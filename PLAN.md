# Plan: Byte Battle – Coding-Practice-App für macOS, Windows & Linux

Name: **Byte Battle**

---

## 1. Getroffene Entscheidungen

| Thema | Entscheidung |
|---|---|
| Plattformen | macOS (Apple Silicon + Intel), Windows 10/11 (x64), Linux (x64) |
| Programmiersprachen | Python, Rust, C |
| Aufgaben | eigene Originalaufgaben, ~150 in Etappen (erster großer Meilenstein: ~50) |
| Daten | komplett lokal, keine Accounts, kein Server |
| Zusammenarbeit | 2 Personen im selben Netzwerk (LAN), eine App ist Host: **zusammen** (geteilter Editor) oder **gegeneinander** (Battle auf Zeit) |
| Sprache | Oberfläche und Aufgaben auf Englisch |
| Toolchains | vorhandene Compiler erkennen, fehlende per Assistent nachinstallieren; Language Server werden mitgeliefert |
| Debugger | ja, als letzte Funktionsphase |

---

## 2. Funktionsumfang

### 2.1 Kern
- **Aufgabenliste:** Suche, Filter (Schwierigkeit, Themen-Tags, Status gelöst/versucht/offen, eigene Listen), Sortierung, „Pick random“
- **Aufgabenansicht:** Beschreibung, Beispiele, Constraints und Tags, schrittweise aufdeckbare Hinweise, Tabs für Editorial, Einsendungen und Notizen
- **Editor (Monaco, der Editor von VS Code):** Syntax-Highlighting, Auto-Save pro Aufgabe und Sprache, Reset auf den Startcode, helles und dunkles Theme, Schriftgröße, Vim- und Emacs-Modus, Tastenkürzel für Run/Submit
- **Run:** Beispieltests plus eigene Testfälle. Ergebnis, Erwartung und `print`-Ausgaben werden getrennt angezeigt
- **Submit:** alle versteckten Tests, Ergebnis *Accepted*, *Wrong Answer* (mit erstem fehlgeschlagenem Testfall), *Time Limit Exceeded*, *Memory Limit Exceeded*, *Runtime Error* oder *Compile Error*
- **Einsendungs-Historie:** Code, Laufzeit und Speicher jeder Einsendung, Diff zwischen zwei Einsendungen
- **Playground:** freier Editor ohne Aufgabe

### 2.2 Auto-Completion & Code-Analyse (Language Server)

| Sprache | Language Server | Funktionen |
|---|---|---|
| Python | Pyright | Vervollständigung, Live-Fehler/Warnungen, Typ-Infos beim Hovern, Signaturhilfe, Formatierung |
| Rust | rust-analyzer | wie Python, plus Inlay-Hints |
| C | clangd | wie Python |

Pyright und rust-analyzer werden mit der App ausgeliefert. clangd ist pro System über 100 MB groß und kommt deshalb vom C-Compiler (Xcode-Tools, llvm-mingw, `clang`-Paket); fehlt es, lädt der Einrichtungsassistent es herunter.

### 2.3 Analyse
- **Laufzeit & Speicher** jeder Einsendung als Verteilungsdiagramm mit „Beats X %“. Gemessen wird lokal gegen mehrere Referenzlösungen unterschiedlicher Güte (Brute Force bis optimal), weil absolute Zeiten vom Rechner abhängen.
- **Komplexitäts-Analyse:** Die App lässt die Lösung mit wachsenden Eingabegrößen laufen und schätzt daraus O(1), O(log n), O(n), O(n log n), O(n²) oder O(2ⁿ) für Zeit und Speicher. Dazu gibt es ein Diagramm. Das Ergebnis ist klar als Schätzung gekennzeichnet.
- **Statistik-Dashboard:** gelöste Aufgaben nach Schwierigkeit, Stärken und Schwächen nach Thema, Aktivitäts-Heatmap, Streak, Erfolgsquote
- **Umsetzung (Phase 4):** Ein „Beats X %“ bräuchte die Laufzeiten vieler anderer Menschen, und die gibt es lokal nicht. Darum zeigt die App jede akzeptierte Einsendung auf einer logarithmischen Achse neben den Referenzlösungen aller drei Sprachen und den eigenen früheren Einsendungen. Alles wird auf demselben Rechner mit denselben Tests gemessen. Dazu kommt der Faktor gegenüber der Referenz in derselben Sprache (z. B. „1.3× slower than“). Für die Komplexität werden die Eingabegrößen aus `generator.scale` ermittelt (bis zur Constraint-Grenze oder bis der Generator n begrenzt), dann wird die Zeit pro Aufruf gemessen (Minimum aus 3 bzw. 7 Wiederholungen). Der Zusatzspeicher pro Aufruf kommt in Python aus tracemalloc, in Rust aus einem zählenden Allocator und in C aus malloc-Wrappern. Beides läuft in einem eigenen Messmodus, normale Läufe bleiben unverändert. Angepasst werden a·f(n)+b mit relativem Fehler. Die einfachere Klasse gewinnt, solange sie höchstens 1,6× schlechter passt (kalibriert an echten Läufen). Die Referenzlösung wird zum Vergleich gleich gemessen. Stack-Speicher (Rekursion) wird nicht erfasst, und bei Design-Klassen wird nur die Zeit gemessen.

### 2.4 Premium-Funktionen
- **Editorials:** mehrere Lösungswege pro Aufgabe, jeweils mit Erklärung, Komplexität und Code in allen 3 Sprachen
- **Study Plans** (eigene, z. B. „Interview Essentials“, „Dynamic Programming“, „Graphs“) mit Fortschrittsanzeige
- **Learn-Bereich:** Themen-Guides (Two Pointers, Sliding Window, Binary Search, BFS/DFS, Backtracking, DP, Heaps, Tries, Union-Find …), jeweils mit passenden Aufgaben verlinkt
- **Mock Interviews / Assessments:** zeitlich begrenzt, zufällige Aufgaben nach Schwierigkeit, Lösungen gesperrt, Auswertung am Ende
- **Daily Challenge,** Streak-Kalender, Badges
- **Debugger:** Breakpoints, Schritt-für-Schritt, Variablen, Call Stack (Python über debugpy, Rust und C über lldb-dap)
- **Eigene Listen und Favoriten,** Notizen pro Aufgabe
- **Backup:** Fortschritt als Datei exportieren und importieren
- **Umsetzung (Phase 5):** 4 Study Plans (`content/plans`) und 16 Themen-Guides (`content/learn`), die mit den Aufgaben verlinkt sind; ein Test prüft, dass jeder Link existiert. Die Daily Challenge wird beim ersten Öffnen des Tages gewählt (bevorzugt ungelöste Aufgaben, die in den letzten 60 Tagen nicht dran waren) und gespeichert, damit die Historie stabil bleibt. 17 Badges werden aus den Einsendungen berechnet, mit Datum und Fortschritt. Mock-Interviews werden im Main-Prozess gespeichert (sie überstehen ein Neuladen) und nach Ablauf automatisch ausgewertet. Einsendungen bis 15 s nach dem Ende zählen noch. Im Playground laufen ganze Programme mit stdin (bb-run `--stdin`). Das Backup ist eine JSON-Datei aller Fortschrittstabellen; beim Import wird jede Spalte geprüft, und alles wird in einer Transaktion ersetzt. Der Ausbau auf 50 Aufgaben ist erreicht.

### 2.5 Zusammen programmieren (LAN)
- Der Host startet eine Session. Die andere App findet sie automatisch im Netzwerk (mDNS/Bonjour) oder verbindet sich per IP-Adresse. Beitritt mit einem 6-stelligen Code.
- Geteilter Editor: Beide tippen gleichzeitig, konfliktfrei dank CRDT (Yjs). Live-Cursor und Markierungen mit Namen.
- Gemeinsame Aufgabe und Sprache, Chat, beide sehen die Run/Submit-Ergebnisse.
- **Interview-Modus:** Eine Person ist Interviewer, sieht Lösung und Hinweise und kann Hinweise freigeben.
- **Sicherheit:** Code läuft **nur auf dem Rechner, auf dem jemand „Run“ klickt**. Die andere Person kann nie Code auf deinem Rechner starten. Die Verbindung wird mit einem Schlüssel verschlüsselt, der aus dem Join-Code abgeleitet wird.
- **Umsetzung (Phase 3):** WebSocket-Server im Main-Prozess (zufälliger Port), Bonjour-Dienst `_bytebattle._tcp`. Der Schlüssel entsteht per scrypt aus Code und Salt, jede Nachricht ist mit AES-256-GCM verschlüsselt und authentifiziert. Nach 5 falschen Codes wird eine Minute lang niemand angenommen. Es gibt höchstens einen Gast. Der Host besitzt das gemeinsame Dokument (ein Y.Text pro Aufgabe und Sprache). Der Gast bearbeitet den Code des Hosts und speichert dabei keine eigenen Entwürfe.

### 2.6 Battle-Modus: gegeneinander auf Zeit (LAN)
- **Battle erstellen:** Der Host wählt eine Aufgabe (oder zufällig nach Schwierigkeit/Thema), das Zeitlimit (z. B. 10 / 20 / 30 / 45 min) und die Rundenzahl (1, Best of 3, Best of 5). Jeder Spieler wählt seine Programmiersprache selbst.
- **Start:** gemeinsamer Countdown 3-2-1, beide bekommen gleichzeitig dieselbe Aufgabe. Jeder arbeitet im eigenen Editor, der Code des Gegners bleibt verborgen.
- **Live-Anzeige des Gegners:** verbleibende Zeit, Anzahl Einsendungen, bestandene Tests beim letzten Submit (z. B. 34/50), Status „tippt …“
- **Sieg:** Wer zuerst *Accepted* hat, gewinnt. Läuft die Zeit ab, gewinnt, wer mehr Tests besteht; bei Gleichstand gewinnt die frühere Einsendung. Optional gibt es Strafzeit pro falscher Einsendung.
- **Während des Battles gesperrt:** Editorial, Hinweise, Lösungen und eigene alte Einsendungen dieser Aufgabe
- **Nach dem Battle:** beide Lösungen nebeneinander mit Laufzeit, Speicher und Komplexität, Revanche-Button
- **Bilanz:** Battle-Historie, Siege/Niederlagen pro Gegner
- **Fairness:** Jede App meldet ihre eigenen Ergebnisse. Das ist für Freunde gedacht und kein Schutz gegen absichtliche Manipulation.
- **Umsetzung (Phase 3):** Der Host ist Schiedsrichter, und alle Zeiten laufen auf seiner Uhr (der Gast gleicht seine Uhr per Ping/Pong ab). Eine Einsendung zählt ab dem Moment, in dem sie gestartet wurde. So verliert ein langsamerer Rechner beim Bewerten keine Zeit. Eine Runde ist entschieden, sobald der Gegner das Ergebnis nicht mehr schlagen kann. Gestartete Einsendungen werden dabei abgewartet. Battle-Runden beginnen mit dem Startcode und lassen die Entwürfe unangetastet. Die Komplexität im Vergleich folgt mit Phase 4.

### 2.7 Nicht enthalten
| Was | Warum |
|---|---|
| Original-LeetCode-Aufgaben, -Texte, -Editorials | Urheberrecht. Stattdessen eigene Aufgaben zu denselben Themen und Mustern |
| Firmen-Tags & Häufigkeit („asked by Google“) | proprietäre Daten, nicht legal beschaffbar |
| Video-Lösungen | kann ich nicht produzieren |
| Vergleich mit anderen Nutzern, Ranglisten, Online-Contests, Diskussionen | Entscheidung: komplett lokal |
| Zusammenarbeit über das Internet | Entscheidung: nur LAN (später nachrüstbar) |

---

## 3. Technik & Architektur

```
┌──────────────────────────────── Electron-App ────────────────────────────────┐
│  Renderer (React + TypeScript)                                               │
│    Aufgabenliste · Aufgabenansicht · Monaco-Editor · Statistik · Study Plans │
│                         │  typisierte IPC                                    │
│  Main-Prozess (Node + TypeScript)                                            │
│    ├─ Problem-Store ── liest Aufgaben aus /problems                          │
│    ├─ Runner ── Rust-Helper (Limits, Messung) ── python3 / rustc / clang     │
│    ├─ LSP-Bridge ── pyright · rust-analyzer · clangd                         │
│    ├─ Debug-Bridge (DAP) ── debugpy · lldb-dap                               │
│    ├─ SQLite ── Einsendungen, Fortschritt, Notizen, Listen                   │
│    └─ Collab ── WebSocket-Server/-Client · Yjs · mDNS                        │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Stack**
- Electron + React + TypeScript (electron-vite), Monaco Editor
- SQLite für alle lokalen Daten
- Yjs (CRDT) und WebSocket für die Zusammenarbeit
- Kleiner Rust-Helper zum Starten des Nutzercodes mit Limits und Messung von Zeit und Spitzenspeicher (macOS: `rusage`, Windows: Job Objects)
- electron-builder für die Installer: `.dmg` (Mac), `.exe` (Windows), AppImage und `.deb` (Linux)
- Tests: Vitest (Unit), Playwright (End-to-End in der echten App), eigener Aufgaben-Validator

**Warum Electron statt Tauri:** Monaco, Pyright und Yjs sind JavaScript/Node-nativ. Electron ist damit auf beiden Systemen die zuverlässigste Basis.

**Compiler / Toolchains**
- Die App erkennt vorhandene Installationen von Python (≥ 3.9), rustc und einem C-Compiler.
- Der Einrichtungsassistent (Menüpunkt „Setup“, Hinweis auf der Aufgabenliste) zeigt pro Sprache Compiler, Language Server und bei Rust die Standardbibliothek-Quellen (`rust-src`):
  - per Klick: `rust-src` nachinstallieren, Xcode Command Line Tools (Mac), llvm-mingw (Windows) und clangd herunterladen – Downloads mit fester Version und SHA-256-Prüfung
  - sonst der passende Befehl für das System, unter Linux je nach Distribution (Arch, Debian/Ubuntu, Fedora, openSUSE)
  - „Test“ kompiliert, startet und bewertet eine echte Lösung – die beste Diagnose auf fremden Rechnern

---

## 4. Aufgaben-Format & Test-System

Jede Aufgabe ist ein Ordner:

```
problems/0001-pair-sum/
  problem.json      # Titel, Schwierigkeit, Tags, Signatur, Limits, Vergleichsmodus, Beispiele, Hinweise
  description.md    # Aufgabentext und Constraints (Beispiele rendert die App aus problem.json)
  editorial.md      # Lösungswege mit Erklärung und Komplexität
  solutions/        # optimal.py, optimal.rs, optimal.c, brute.py
  generator.ts      # versteckte Tests, Zufallseingaben, Constraint-Prüfung
  checker.ts        # nur bei Aufgaben mit mehreren richtigen Antworten
  tests.json        # generiert (npm run gen-tests) und eingecheckt
```

Die erwarteten Ergebnisse der Beispiele werden genauso berechnet wie alle anderen. Text und Ergebnis können also nicht auseinanderlaufen.

Der Generator ist in TypeScript geschrieben, damit die App ihn für die Komplexitäts-Analyse selbst ausführen kann, auch wenn kein Python installiert ist.

**Sprachneutrale Signatur:** Daraus erzeugt die App automatisch Startcode und Test-Harness für jede Sprache:
- Python: `class Solution:` / `def pairSum(self, nums: List[int], target: int) -> List[int]:`
- Rust: `impl Solution { pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> }`
- C: `int* pairSum(int* nums, int numsSize, int target, int* returnSize)` (übliche C-Konvention mit Größenparametern und `malloc`)

**Unterstützte Typen:** int, long, double, bool, string, char, Arrays (auch verschachtelt), Linked List, Binary Tree, Graph, außerdem „Design“-Aufgaben (Klasse mit Methoden, z. B. ein LRU-Cache).

**Vergleichsmodi:** exakt, Reihenfolge egal, Fließkomma-Toleranz oder ein eigener Checker (TypeScript, läuft in der App).

**Zeitlimits** gelten pro Sprache (Python bekommt einen Faktor, weil es langsamer ist).

### Qualitätssicherung jeder Aufgabe
Läuft automatisch, lokal und in CI auf Mac und Windows:
1. Alle Test-Eingaben werden gegen die Constraints validiert.
2. Die optimalen Referenzlösungen in Python, Rust und C und die Brute-Force-Lösung müssen auf allen Tests übereinstimmen. Zusätzlich laufen Tausende Zufallseingaben (Differential Testing).
3. Der Startcode muss in allen 3 Sprachen kompilieren.
4. Die optimale Lösung muss deutlich unter dem Zeitlimit bleiben. Wo sinnvoll, muss Brute Force bei großen Tests ein TLE bekommen, damit das Limit aussagekräftig ist.

**Eine Aufgabe, die nicht alle Prüfungen besteht, kommt nicht in die App.**

---

## 5. Etappen

Am Ende jeder Phase gibt es eine lauffähige App, die du testen kannst. Nach jeder Phase halte ich an und hole dein Feedback ein.

| Phase | Inhalt | Abnahme |
|---|---|---|
| **0 – Fundament** | Projekt-Setup, Aufgaben-Format, Harness-Generator für 3 Sprachen, Runner mit Limits, Validator, 5 Pilotaufgaben | Validator und Runner-Tests grün |
| **1 – MVP** | Aufgabenliste, Aufgabenansicht, Editor (inkl. Vim-Modus), Run/Submit, eigene Testfälle, Einsendungen, SQLite, ~20 Aufgaben, Installer für alle drei Systeme | Aufgaben in allen 3 Sprachen lösbar, E2E-Tests grün (auch gegen die gepackten Apps) |
| **2 – Auto-Completion** | LSP-Bridge, Pyright / rust-analyzer / clangd, Rust-Fehler direkt von `rustc`, Einrichtungsassistent | Vervollständigung und Fehleranzeige in allen 3 Sprachen (auch in den gepackten Apps) |
| **3 – Zusammen & Battle** | LAN-Session, geteilter Editor, Cursor, Chat, geteilte Ergebnisse, Interview-Modus; Battle-Modus mit Countdown, Zeitlimit, Runden, Live-Fortschritt, Auswertung, Bilanz | zwei App-Instanzen arbeiten zusammen und spielen ein Battle (auf einem Rechner und auf zwei Rechnern) |
| **4 – Analyse** | Laufzeit/Speicher-Verteilung, Komplexitäts-Schätzung, Statistik-Dashboard, Heatmap | Analyse stimmt für Referenzlösungen bekannter Komplexität |
| **5 – Premium** | Editorials, Hints, Study Plans, Learn, Mock Interviews, Daily, Listen, Notizen, Badges, Backup, Playground; Ausbau auf ~50 Aufgaben | alle Funktionen per E2E-Test abgedeckt |
| **6 – Debugger** | Breakpoints, Stepping, Variablen, Call Stack für Python, Rust, C | Debug-Sitzung in allen 3 Sprachen |
| **7 – Inhalte & Release** | Ausbau auf ~150 Aufgaben, Installer `.dmg` / `.exe` / AppImage / `.deb`, Feinschliff | Installer laufen auf allen drei Systemen |

Der Debugger kommt zuletzt, weil er das größte technische Risiko trägt, vor allem unter Windows.

**Umsetzung Coach (Phase 7):** Der Coach (`src/core/coach`) liest den Code, ohne ihn auszuführen. Ein kleiner Tokenizer findet Schleifen, worüber sie laufen und wie sie verschachtelt sind. Er erkennt amortisierte Muster (monotoner Stack, zwei Zeiger, BFS-Ebenen, Nachbarn eines Knotens), versteckte lineare Arbeit in Schleifen (`x in list`, `pop(0)`, Slicing, `strlen`, `.chars().nth`), Hilfsfunktionen sowie Rekursion mit und ohne Memoisierung. Daraus schätzt er die Laufzeitkomplexität und vergleicht sie mit dem Ziel der Aufgabe und den Ansätzen im Editorial. Er rechnet vor, wie viele Schritte das bei der größten Eingabe bedeutet. Fehler (falsche Antwort, Laufzeit- und Compilerfehler) erklärt er, und er gibt eine Leiter von Tipps: eigene Leitfrage, dann Hinweis 1–3, dann der passende Editorial-Ansatz. Kalibriert ist er an allen 453 Referenz- und 77 Brute-Force-Lösungen (`npx tsx tools/coach-calibrate.ts`, Test in `tests/coach.test.ts`). Referenzlösungen hält er höchstens in wenigen Sonderfällen für zu langsam, Brute-Force-Lösungen erkennt er zu über 80 %. In Battles, Mock-Interviews und für Kandidaten im Interview-Modus ist er ausgeblendet. Dazu kommen „Use as test case“ für fehlschlagende Eingaben, eine kompaktere Navigation (selten genutzte Seiten unter „More“) und eine Problemliste mit Seitenleiste wie bei LeetCode. Releases entstehen per Tag `v*` automatisch auf GitHub. Die Installations- und Bedienungsanleitungen liegen in `docs/`.

**Umsetzung Inhalte (Phase 7):** 151 Aufgaben in einer Roadmap nach dem Vorbild von NeetCode (`content/roadmap.json`): 18 Themen mit Voraussetzungen, je ein Guide und die Aufgaben von leicht nach schwer. Jede Aufgabe gehört zu genau einem Thema, das prüfen Tests. Ausgewählt sind die Aufgaben nach ihrem Lernwert: Jede Aufgabe übt ein Muster, das später wieder vorkommt (z. B. Monotone-Deque, Floyd, Kahn, Dijkstra mit max, Bellman-Ford mit Rundenlimit, Prim, Hierholzer, Intervall-DP, Zustandsautomaten). Jede Aufgabe hat drei aufeinander aufbauende Hinweise und ein Editorial mit Intuition, Ansätzen von Brute Force bis optimal (mit Komplexität) und typischen Fehlern. Die Referenzlösungen sind lesbar kommentiert und folgen dem Ansatz aus dem Editorial. Die 17 Guides erklären die Muster mit Bezug auf die Aufgaben. Die Study Plans nutzen den ganzen Bestand (Interview Essentials: 70 Aufgaben). Jede Aufgabe besteht die volle Validierung (Abschnitt 4) in allen drei Sprachen.

**Umsetzung Debugger (Phase 6):** Python wird über einen eigenen Tracer (sys.settrace, ein Skript, das die normale Harness ausführt und über einen lokalen Socket mit der App spricht) debuggt. Dafür braucht es kein debugpy und keine Downloads. Rust und C laufen über lldb-dap per Debug Adapter Protocol (Xcode CLT, Homebrew LLVM, Linux-Paket `lldb`, Windows LLVM). Debug-Builds werden ohne Optimierung mit vollen Debug-Infos direkt im Zielordner gebaut, weil die Debug-Infos absolute Pfade enthalten. Rust nutzt die lldb-Formatierer aus dem rustc-sysroot (Vec, HashMap, String). Bei C werden Zeiger mit passendem `…Size`-Parameter als Array angezeigt. Der Aufrufstapel zeigt nur Frames der eigenen Lösung. Am Ende kommt das Ergebnis des Testfalls mit Vergleich zur erwarteten Antwort.

---

## 6. Qualitätssicherung

Fehlerfreiheit lässt sich bei Software dieser Größe nicht garantieren. So halte ich die Fehlerzahl so klein wie möglich:
- Unit-Tests für Runner, Harness-Generator, Parser, Vergleichsmodi und Komplexitäts-Schätzung
- Automatische Validierung jeder Aufgabe (siehe Abschnitt 4)
- End-to-End-Tests, die durch die echte App klicken (Playwright)
- Collab-Tests mit zwei App-Instanzen
- CI auf macOS **und** Windows über GitHub Actions
- Nach jeder Phase starte und teste ich die App selbst auf deinem Mac

---

## 7. Risiken & Einschränkungen

- **Windows:** Ich arbeite auf deinem Mac und kann Windows nicht direkt starten. Windows-Builds und -Tests laufen über GitHub Actions (dafür brauchen wir ein GitHub-Repo). Eine abschließende manuelle Prüfung auf einem echten Windows-PC ist empfehlenswert.
- **Keine Signatur:** Ohne Apple-Developer-Account (99 $/Jahr) zeigt macOS beim ersten Start eine Warnung (Rechtsklick → Öffnen). Windows zeigt eine SmartScreen-Warnung. Für den privaten Gebrauch ist das unproblematisch.
- **Code-Ausführung:** Nutzercode läuft lokal mit deinen Benutzerrechten. Zeit, Speicher und Ausgabe sind begrenzt, eine vollständige Sandbox gibt es aber nicht. Beim gemeinsamen Programmieren kann dein Partner Code in den geteilten Editor tippen, den du dann ausführst. Darum nur mit Personen zusammenarbeiten, denen du vertraust.
- **Debugger unter Windows:** lldb-dap ist unter Windows weniger ausgereift als unter macOS.
- **Messwerte** für Laufzeit und Speicher schwanken je nach Rechnerlast. „Beats X %“ bezieht sich auf die Referenzlösungen.
- **Python 3.9** auf deinem Mac ist die alte System-Version. Sie funktioniert, empfohlen ist aber 3.12 oder neuer.

---

## 8. Infrastruktur

- **Repo:** öffentlich auf GitHub (`Jannis241/byte-battle`).
- **CI (GitHub Actions) bei jedem Push:** Typprüfung, alle Tests und die komplette Aufgaben-Validierung
  - Windows: Python 3.12 (zusätzlich 3.9), rustc (MSVC), llvm-mingw clang
  - Linux: Python 3.12, rustc, clang (C-Tests zusätzlich mit gcc)
  - macOS wird lokal getestet.
- **Windows-PC und Linux-PC:** manueller Test der Builds am Ende jeder Phase; in Phase 3 zusammen mit dem Mac für Tests im LAN zwischen allen drei Systemen.
