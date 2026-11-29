import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrowserWindow, app, dialog, shell } from 'electron';
import { detectToolchains } from '../core/toolchains';
import { Store } from './db';
import { createApi, registerIpc } from './ipc';
import { Judge } from './judge';
import { appPaths } from './paths';
import { ProblemStore } from './problems';

// Tests and portable setups can point the app at their own data folder.
if (process.env.BB_USER_DATA) app.setPath('userData', path.resolve(process.env.BB_USER_DATA));

const here = path.dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;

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
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  win.webContents.on('will-navigate', (event, url) => {
    if (!devUrl || !url.startsWith(devUrl)) event.preventDefault();
  });

  if (devUrl) void win.loadURL(devUrl);
  else void win.loadFile(path.join(here, '../renderer/index.html'));
}

async function start(): Promise<void> {
  const paths = appPaths();
  if (!fs.existsSync(paths.bbRun)) throw new Error(`The bb-run helper is missing: ${paths.bbRun}`);
  const problems = new ProblemStore(paths.problemsDir);
  if (problems.all().length === 0) throw new Error(`No problems found in ${paths.problemsDir}`);
  const store = new Store(paths.database);
  const toolchains = () => detectToolchains();
  const judge = new Judge({ problems, store, toolchains, cacheDir: paths.cacheDir, bbRun: paths.bbRun });
  registerIpc(createApi({ problems, store, judge, toolchains }));
  void toolchains(); // warm up detection while the window loads
  app.on('before-quit', () => store.close());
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
