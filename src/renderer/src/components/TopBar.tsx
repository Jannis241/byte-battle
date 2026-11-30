import { useEffect, useRef, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { Lang } from '../../../shared/api';
import { api, errorMessage } from '../api';
import { useCollab } from '../collab/store';
import { href, useRoute } from '../router';
import { useApp } from '../store';
import { IconList, IconMinus, IconMoon, IconPlus, IconSun, Logo, Select, cx } from './ui';

function ToolchainPills() {
  const toolchains = useApp((s) => s.toolchains);
  if (toolchains.length === 0) return <span className="text-xs text-faint">Detecting compilers…</span>;
  return (
    <a href={href({ name: 'setup' })} className="flex items-center gap-1.5" data-testid="toolchains" title="Languages – click to open the setup">
      {toolchains.map((t) => (
        <span
          key={t.lang}
          title={t.available ? `${LANG_LABEL[t.lang]} ${t.version}\n${t.path}` : `${LANG_LABEL[t.lang]} not found`}
          className={cx(
            'inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs',
            t.available ? 'text-muted' : 'text-bad',
          )}
        >
          <span className={cx('h-1.5 w-1.5 rounded-full', t.available ? 'bg-ok' : 'bg-bad')} />
          {t.lang === 'python' ? 'Python' : LANG_LABEL[t.lang]}
        </span>
      ))}
    </a>
  );
}

/** Export and import all progress as one file. */
function BackupSection() {
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const exportIt = async () => {
    try {
      const r = await api.exportBackup();
      if (r) setMessage({ text: `Saved ${r.summary.submissions} submissions to ${r.path}` });
    } catch (e) {
      setMessage({ text: errorMessage(e), bad: true });
    }
  };
  const importIt = async () => {
    try {
      const r = await api.importBackup();
      if (r) {
        setMessage({ text: `Imported ${r.submissions} submissions. Reloading…` });
        setTimeout(() => window.location.reload(), 800);
      }
    } catch (e) {
      setMessage({ text: errorMessage(e), bad: true });
    }
  };
  return (
    <div className="border-t border-line pt-3">
      <div className="mb-2 text-sm text-muted">
        Progress
        <span className="block text-xs text-faint">Submissions, drafts, notes, lists, battles – as one file</span>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => void exportIt()} className="flex-1 rounded-md bg-panel-3 px-2 py-1.5 text-xs hover:brightness-110" data-testid="backup-export">
          Export…
        </button>
        <button type="button" onClick={() => void importIt()} className="flex-1 rounded-md bg-panel-3 px-2 py-1.5 text-xs hover:brightness-110" data-testid="backup-import">
          Import…
        </button>
      </div>
      {message && (
        <div className={cx('mt-2 text-xs break-all', message.bad ? 'text-bad' : 'text-muted')} data-testid="backup-message">
          {message.text}
        </div>
      )}
      <div className="mt-1 text-[11px] text-faint">Importing replaces everything you have now.</div>
    </div>
  );
}

function SettingsMenu() {
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-md px-2.5 py-1.5 text-sm text-muted hover:bg-panel-3 hover:text-fg"
        data-testid="settings-button"
      >
        Settings
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-line bg-panel p-3 shadow-xl" data-testid="settings-menu">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted">Theme</span>
            <div className="flex rounded-md bg-panel-2 p-0.5">
              {(['dark', 'light'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void update({ theme: t })}
                  className={cx(
                    'inline-flex items-center gap-1 rounded px-2 py-1 text-xs',
                    settings.theme === t ? 'bg-panel-3 text-fg' : 'text-muted',
                  )}
                >
                  {t === 'dark' ? <IconMoon className="h-3.5 w-3.5" /> : <IconSun className="h-3.5 w-3.5" />}
                  {t === 'dark' ? 'Dark' : 'Light'}
                </button>
              ))}
            </div>
          </div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted">Editor font size</span>
            <div className="flex items-center gap-1">
              <button type="button" className="rounded p-1 hover:bg-panel-3" onClick={() => void update({ fontSize: settings.fontSize - 1 })}>
                <IconMinus />
              </button>
              <span className="w-6 text-center text-sm tabular-nums">{settings.fontSize}</span>
              <button type="button" className="rounded p-1 hover:bg-panel-3" onClick={() => void update({ fontSize: settings.fontSize + 1 })}>
                <IconPlus />
              </button>
            </div>
          </div>
          <label className="mb-3 flex cursor-pointer items-center justify-between">
            <span className="text-sm text-muted">
              Vim mode
              <span className="block text-xs text-faint">Motions, operators and : commands</span>
            </span>
            <input
              type="checkbox"
              checked={settings.vimMode}
              onChange={(e) => void update({ vimMode: e.target.checked })}
              className="h-4 w-4 accent-[var(--accent)]"
              data-testid="vim-toggle"
            />
          </label>
          <label className="mb-3 flex cursor-pointer items-center justify-between">
            <span className="text-sm text-muted">
              IntelliSense
              <span className="block text-xs text-faint">Completion, errors and hover help (reloads the window)</span>
            </span>
            <input
              type="checkbox"
              checked={settings.languageServers}
              onChange={(e) => void update({ languageServers: e.target.checked }).then(() => window.location.reload())}
              className="h-4 w-4 accent-[var(--accent)]"
              data-testid="lsp-toggle"
            />
          </label>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted">Default language</span>
            <Select<Lang>
              value={settings.defaultLang}
              onChange={(v) => void update({ defaultLang: v })}
              options={(['python', 'rust', 'c'] as const).map((l) => ({ value: l, label: LANG_LABEL[l] }))}
            />
          </div>
          <BackupSection />
        </div>
      )}
    </div>
  );
}

function TogetherLink({ active }: { active: boolean }) {
  const session = useCollab((s) => s.session);
  const battle = useCollab((s) => s.battle);
  const label =
    session.status === 'connected'
      ? battle && (battle.phase === 'playing' || battle.phase === 'countdown')
        ? `Battle vs ${session.peerName}`
        : `With ${session.peerName}`
      : session.status === 'hosting'
        ? 'Waiting…'
        : 'Together';
  return (
    <a
      href={href({ name: 'session' })}
      className={cx('inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm', active ? 'text-fg' : 'text-muted hover:text-fg')}
      data-testid="nav-together"
    >
      {session.status !== 'idle' && (
        <span className={cx('h-1.5 w-1.5 rounded-full', session.status === 'connected' ? 'bg-ok' : 'animate-pulse bg-warn')} />
      )}
      {label}
    </a>
  );
}

/** Less frequent destinations, behind one button. */
function MoreMenu({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);
  const items = [
    { name: 'playground' as const, label: 'Playground', hint: 'Run whole programs with your own input' },
    { name: 'setup' as const, label: 'Setup', hint: 'Compilers, language servers and debuggers' },
  ];
  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cx('rounded-md px-2.5 py-1.5 text-sm', active || open ? 'text-fg' : 'text-muted hover:text-fg')}
        data-testid="nav-more"
      >
        More ▾
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-2 w-64 rounded-lg border border-line bg-panel p-1.5 shadow-xl">
          {items.map((it) => (
            <a
              key={it.name}
              href={href({ name: it.name })}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 hover:bg-panel-3"
              data-testid={`nav-${it.name}`}
            >
              <span className="block text-sm">{it.label}</span>
              <span className="block text-xs text-faint">{it.hint}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function TopBar() {
  const route = useRoute();
  const link = (active: boolean) => cx('inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm', active ? 'text-fg' : 'text-muted hover:text-fg');
  return (
    <header className="flex h-12 flex-none items-center gap-4 border-b border-line bg-panel px-4">
      <a href={href({ name: 'list' })} className="flex items-center gap-2 font-semibold tracking-tight">
        <Logo />
        <span>Byte Battle</span>
      </a>
      <nav className="flex items-center gap-0.5">
        <a href={href({ name: 'list' })} className={link(route.name === 'list' || route.name === 'problem')} data-testid="nav-problems">
          <IconList />
          Problems
        </a>
        <a href={href({ name: 'roadmap' })} className={link(route.name === 'roadmap' || route.name === 'topic')} data-testid="nav-roadmap">
          Roadmap
        </a>
        <a href={href({ name: 'learn' })} className={link(route.name === 'learn' || route.name === 'guide' || route.name === 'plan')} data-testid="nav-learn">
          Learn
        </a>
        <a href={href({ name: 'mock' })} className={link(route.name === 'mock')} data-testid="nav-mock" title="Timed mock interviews">
          Mock
        </a>
        <TogetherLink active={route.name === 'session'} />
        <a href={href({ name: 'stats' })} className={link(route.name === 'stats')} data-testid="nav-stats">
          Stats
        </a>
        <MoreMenu active={route.name === 'playground' || route.name === 'setup'} />
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden lg:block">
          <ToolchainPills />
        </div>
        <SettingsMenu />
      </div>
    </header>
  );
}
