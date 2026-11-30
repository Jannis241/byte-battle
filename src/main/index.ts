import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BrowserWindow, app, dialog, ipcMain, shell } from 'electron';
import type { Lang } from '../core/lang';
import { detectToolchains, setExtraToolDirs } from '../core/toolchains';
import { VERDICT_LABEL } from '../core/verdict';
import { Store } from './db';
import { EVENTS, IPC, type SetupProgress } from '../shared/api';
import { createApi, parseLang, registerIpc } from './ipc';
import { LspManager } from './lsp/manager';
import { SessionManager } from './net/manager';
import { Insights } from './insights';
import { DebugManager } from './debug/manager';
import { runProgram } from '../core/runner';
import { missingToolchainMessage } from './judge';
import type { ProgramRequest, ProgramResponse } from '../shared/api';
import { Judge } from './judge';
import { appPaths } from './paths';
import { ProblemStore } from './problems';
import { llvmMingwBin } from './setup';

// Tests and portable setups can point the app at their own data folder.
if (process.env.BB_USER_DATA) app.setPath('userData', path.resolve(process.env.BB_USER_DATA));

const here = path.dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;
/** Set once the debugger exists; F11 must reach it before the default menu turns it into "full screen". */
let debugKeys: ((event: Electron.Event, input: Electron.Input) => void) | null = null;

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    title: 'Byte Battle',
    backgroundColor: '#0e1014',
    webPreferences: {
      preload: path.join(here, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = win;
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  // links open in the system browser, the app itself never navigates away
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('before-input-event', (event, input) => debugKeys?.(event, input));
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  const indexFile = path.join(here, '../renderer/index.html');
  const ownUrl = devUrl ?? pathToFileURL(indexFile).href;
  win.webContents.on('will-navigate', (event, url) => {
    // reloading the app's own page is fine (after a settings change or an import)
    if (url.split('#')[0] !== ownUrl.split('#')[0] && !(devUrl && url.startsWith(devUrl))) event.preventDefault();
  });

  if (devUrl) void win.loadURL(devUrl);
  else void win.loadFile(indexFile);
}

async function start(): Promise<void> {
  const paths = appPaths();
  if (!fs.existsSync(paths.bbRun)) throw new Error(`The bb-run helper is missing: ${paths.bbRun}`);
  const problems = new ProblemStore(paths.problemsDir);
  if (problems.all().length === 0) throw new Error(`No problems found in ${paths.problemsDir}`);
  const store = new Store(paths.database);
  setExtraToolDirs([llvmMingwBin(paths.toolsDir)]);
  const toolchains = (refresh = false) => detectToolchains(refresh);
  const judge = new Judge({ problems, store, toolchains, cacheDir: paths.cacheDir, bbRun: paths.bbRun });

  // self-test of the setup assistant: judge the reference solution of the first problem
  const selfTest = async (lang: Lang): Promise<string | null> => {
    const first = problems.all()[0]!;
    try {
      const r = await judge.run(first.slug, lang, problems.referenceSolution(first.slug, lang), first.examples.map((e) => e.input));
      if (r.kind !== 'result') return r.message;
      if (r.verdict === 'accepted') return null;
      return [VERDICT_LABEL[r.verdict], r.compileOutput, r.message].filter(Boolean).join('\n\n');
    } catch (e) {
      return (e as Error).message;
    }
  };
  const setup = {
    toolsDir: paths.toolsDir,
    locations: paths.lsp,
    toolchains,
    selfTest,
    onProgress: (p: SetupProgress) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send(EVENTS.setupProgress, p);
    },
  };
  const session = new SessionManager(
    () => store.getSettings().displayName,
    (event) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send(EVENTS.session, event);
    },
  );
  const insights = new Insights({ problems, store, toolchains, cacheDir: paths.cacheDir, bbRun: paths.bbRun });
  const runProgramFor = async (req: ProgramRequest): Promise<ProgramResponse> => {
    const tools = await toolchains();
    if (!tools[req.lang]) throw new Error(missingToolchainMessage(req.lang));
    const { cpuMs: _cpu, ...r } = await runProgram({ ...req, toolchains: tools, cacheDir: paths.cacheDir, bbRun: paths.bbRun });
    return r;
  };
  const backup = {
    appVersion: app.getVersion(),
    async pickSave(defaultName: string) {
      const r = await dialog.showSaveDialog(mainWindow!, {
        title: 'Export progress',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: [{ name: 'Byte Battle backup', extensions: ['json'] }],
      });
      return r.canceled || !r.filePath ? null : r.filePath;
    },
    async pickOpen() {
      const r = await dialog.showOpenDialog(mainWindow!, {
        title: 'Import progress',
        properties: ['openFile'],
        filters: [{ name: 'Byte Battle backup', extensions: ['json'] }],
      });
      return r.canceled || r.filePaths.length === 0 ? null : r.filePaths[0]!;
    },
  };
  const debug = new DebugManager({
    problems,
    judge,
    toolchains,
    cacheDir: paths.cacheDir,
    extraToolDirs: () => [llvmMingwBin(paths.toolsDir)],
    emit: (event) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send(EVENTS.debug, event);
    },
  });
  registerIpc(createApi({ problems, store, judge, toolchains, setup, session, insights, runProgram: runProgramFor, backup, debug }));
  debugKeys = (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'F11' || !debug.active) return;
    event.preventDefault();
    void debug.command(input.shift ? 'stepOut' : 'stepIn');
  };

  const lsp = new LspManager({
    root: paths.lspRoot,
    locations: paths.lsp,
    toolchains,
    slugs: () => problems.all().map((p) => p.slug),
    onStatus: (status) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send(EVENTS.lspStatus, status);
    },
  });
  ipcMain.handle(IPC.lspConnect, (event, raw: unknown) => {
    const lang = parseLang(raw);
    return lsp.connect(lang, (port) => event.sender.postMessage(EVENTS.lspPort, { lang }, [port]));
  });

  void toolchains(); // warm up detection while the window loads
  app.on('before-quit', () => {
    debug.stop();
    session.destroy();
    lsp.stopAll();
    store.close();
  });
  createWindow();
}

app.whenReady().then(
  () =>
    start().catch((e: Error) => {
      dialog.showErrorBox('Byte Battle could not start', e.stack ?? e.message);
      app.exit(1);
    }),
  () => app.exit(1),
);

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && app.isReady()) createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
