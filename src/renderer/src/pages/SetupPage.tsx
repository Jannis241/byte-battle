import { useCallback, useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { DebuggerInfo, Lang, SetupActionId, SetupLanguage, SetupProgress, SetupResult, SetupStatus } from '../../../shared/api';
import { api, errorMessage } from '../api';
import { Button, IconCheck, IconReset, IconSpinner, IconX, cx } from '../components/ui';
import { restartLanguageServers } from '../lsp';
import { useApp } from '../store';

function ProgressLine({ p }: { p: SetupProgress }) {
  if (p.phase === 'download' && p.total) {
    const share = Math.min(1, (p.received ?? 0) / p.total);
    return (
      <div className="mt-2">
        <div className="h-1.5 overflow-hidden rounded-full bg-panel-3">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${share * 100}%` }} />
        </div>
        <div className="mt-1 text-xs text-muted">
          Downloading … {((p.received ?? 0) / 1048576).toFixed(0)} of {(p.total / 1048576).toFixed(0)} MB
        </div>
      </div>
    );
  }
  const text = { download: 'Downloading …', verify: 'Checking the download …', extract: 'Unpacking …', run: p.message ?? 'Running …', done: 'Done', error: p.message ?? 'Failed' }[p.phase];
  return <div className={cx('mt-2 text-xs', p.phase === 'error' ? 'text-bad' : 'text-muted')}>{text}</div>;
}

function CommandBox({ label, command }: { label: string; command: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2">
      <div className="mb-1 text-xs text-muted">{label} – run in a terminal:</div>
      <div className="flex items-center gap-2 rounded-md bg-panel-2 px-3 py-2">
        <code className="flex-1 font-mono text-[13px] break-all">{command}</code>
        <button
          type="button"
          className="rounded px-2 py-0.5 text-xs text-muted hover:bg-panel-3 hover:text-fg"
          onClick={() =>
            void navigator.clipboard.writeText(command).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            })
          }
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

function LanguageCard({
  l,
  progress,
  busy,
  onAction,
}: {
  l: SetupLanguage;
  progress: Partial<Record<SetupActionId, SetupProgress>>;
  busy: boolean;
  onAction: (id: SetupActionId) => Promise<void>;
}) {
  const [test, setTest] = useState<SetupResult | 'running' | null>(null);
  const ready = l.items.every((i) => i.ok);
  const runTest = async (lang: Lang) => {
    setTest('running');
    try {
      setTest(await api.setupTest(lang));
    } catch (e) {
      setTest({ ok: false, message: errorMessage(e) });
    }
  };
  return (
    <section className="rounded-xl border border-line bg-panel p-5" data-testid={`setup-${l.lang}`}>
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-lg font-semibold">{LANG_LABEL[l.lang]}</h2>
        <span className={cx('rounded-full px-2.5 py-0.5 text-xs', ready ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn')} data-testid={`setup-${l.lang}-state`}>
          {ready ? 'Ready' : 'Needs attention'}
        </span>
        <Button className="ml-auto" onClick={() => void runTest(l.lang)} disabled={test === 'running'} testId={`setup-${l.lang}-test`}>
          {test === 'running' ? <IconSpinner /> : null}
          Test
        </Button>
      </div>

      <ul className="space-y-2">
        {l.items.map((i) => (
          <li key={i.id} className="flex items-start gap-2.5">
            {i.ok ? <IconCheck className="mt-0.5 text-ok" /> : <IconX className="mt-0.5 text-bad" />}
            <div className="min-w-0">
              <div className="text-sm">{i.label}</div>
              <div className="font-mono text-xs break-all text-faint">{i.detail}</div>
            </div>
          </li>
        ))}
      </ul>

      {l.actions.length > 0 && (
        <div className="mt-4 space-y-2">
          {l.actions.map((a) => (
            <div key={a.id}>
              <Button variant="primary" disabled={busy} onClick={() => void onAction(a.id)} testId={`setup-action-${a.id}`}>
                {a.label}
                {a.sizeMb ? <span className="font-normal opacity-80">({a.sizeMb} MB)</span> : null}
              </Button>
              {progress[a.id] && <ProgressLine p={progress[a.id]!} />}
            </div>
          ))}
        </div>
      )}

      {l.commands.map((c) => (
        <CommandBox key={c.command} label={c.label} command={c.command} />
      ))}

      {test && test !== 'running' && (
        <pre
          className={cx('mt-4 rounded-md px-3 py-2 text-[13px] whitespace-pre-wrap', test.ok ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad')}
          data-testid={`setup-${l.lang}-result`}
        >
          {test.message}
        </pre>
      )}
    </section>
  );
}

/** Which languages can be debugged here, and how to add a missing debugger. */
function Debuggers() {
  const [list, setList] = useState<DebuggerInfo[] | null>(null);
  useEffect(() => {
    void api.debuggers().then(setList);
  }, []);
  if (!list) return null;
  return (
    <div className="rounded-xl border border-line bg-panel p-5" data-testid="setup-debuggers">
      <h2 className="text-base font-semibold">Debugger</h2>
      <p className="mt-1 text-sm text-muted">Breakpoints, stepping and variables. Python is debugged by Byte Battle itself; Rust and C use LLDB (lldb-dap).</p>
      <div className="mt-3 space-y-2">
        {list.map((d) => (
          <div key={d.lang} className="flex items-start gap-2 text-sm">
            {d.available ? <IconCheck className="mt-0.5 h-4 w-4 text-ok" /> : <IconX className="mt-0.5 h-4 w-4 text-bad" />}
            <span className="w-20 font-medium">{LANG_LABEL[d.lang]}</span>
            <span className={cx('min-w-0 flex-1 break-all', d.available ? 'text-muted' : 'text-bad')}>
              {d.available ? `${d.name}${d.path ? ` – ${d.path}` : ''}` : d.hint}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SetupPage() {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Partial<Record<SetupActionId, SetupProgress>>>({});
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  const [checking, setChecking] = useState(false);
  const refreshToolchains = useApp((s) => s.refreshToolchains);

  const load = useCallback(async (refresh: boolean) => {
    setChecking(true);
    try {
      setStatus(await api.setupStatus(refresh));
      if (refresh) await refreshToolchains();
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setChecking(false);
    }
  }, [refreshToolchains]);

  useEffect(() => {
    void load(false);
    return window.bbEvents.onSetupProgress((p) => setProgress((old) => ({ ...old, [p.action]: p })));
  }, [load]);

  const onAction = async (id: SetupActionId) => {
    setBusy(true);
    try {
      const r = await api.setupRun(id);
      setProgress((old) => ({ ...old, [id]: { action: id, phase: r.ok ? 'done' : 'error', message: r.message } }));
      if (r.ok) setChanged(true);
      await load(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8">
        <div className="mb-6 flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Setup</h1>
            <p className="mt-1 text-sm text-muted">Compilers and IntelliSense for Python, Rust and C on this computer.</p>
          </div>
          <div className="ml-auto flex gap-2">
            {changed && (
              <Button onClick={restartLanguageServers} testId="setup-restart">
                Restart IntelliSense
              </Button>
            )}
            <Button onClick={() => void load(true)} disabled={checking} testId="setup-recheck">
              {checking ? <IconSpinner /> : <IconReset />}
              Check again
            </Button>
          </div>
        </div>
        {error && <div className="mb-4 rounded-md bg-bad/10 px-3 py-2 text-sm text-bad">{error}</div>}
        {!status ? (
          <div className="flex items-center gap-2 text-muted">
            <IconSpinner /> Checking …
          </div>
        ) : (
          <div className="space-y-4">
            {status.languages.map((l) => (
              <LanguageCard key={l.lang} l={l} progress={progress} busy={busy} onAction={onAction} />
            ))}
            <Debuggers />
          </div>
        )}
      </div>
    </div>
  );
}
