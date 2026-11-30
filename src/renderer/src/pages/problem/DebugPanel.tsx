/** Debugger panel: controls, call stack, variables, program output and the result. */

import { useEffect, useState } from 'react';
import type { DebugCommand, DebugVariable } from '../../../../shared/api';
import { api } from '../../api';
import { IconSpinner, ValueBox, cx } from '../../components/ui';
import { useDebug } from '../../debug';

const CONTROLS: { cmd: DebugCommand | 'stop'; label: string; key: string; icon: string }[] = [
  { cmd: 'continue', label: 'Continue', key: 'F5', icon: '▶' },
  { cmd: 'next', label: 'Step over', key: 'F10', icon: '↷' },
  { cmd: 'stepIn', label: 'Step into', key: 'F11', icon: '↓' },
  { cmd: 'stepOut', label: 'Step out', key: '⇧F11', icon: '↑' },
  { cmd: 'stop', label: 'Stop', key: '⇧F5', icon: '■' },
];

function VariableRow({ v, depth, stopId }: { v: DebugVariable; depth: number; stopId: number }) {
  const [open, setOpen] = useState(false);
  const [children, setChildren] = useState<DebugVariable[] | null>(null);
  const expandable = v.ref > 0;
  useEffect(() => {
    if (!open || children !== null || !expandable) return;
    let alive = true;
    void api.debugVariables(v.ref).then((c) => alive && setChildren(c));
    return () => {
      alive = false;
    };
  }, [open, children, expandable, v.ref]);
  return (
    <div>
      <button
        type="button"
        onClick={() => expandable && setOpen((o) => !o)}
        className={cx('flex w-full items-baseline gap-1.5 rounded px-1 py-0.5 text-left font-mono text-[12px] hover:bg-panel-3', !expandable && 'cursor-default')}
        style={{ paddingLeft: 4 + depth * 14 }}
        title={v.type ? `${v.name}: ${v.type}` : v.name}
        data-testid={`debug-var-${v.name}`}
      >
        <span className={cx('w-3 flex-none text-faint', !expandable && 'invisible')}>{open ? '▾' : '▸'}</span>
        <span className="text-accent">{v.name}</span>
        <span className="text-faint">=</span>
        <span className="min-w-0 truncate text-fg" data-testid="debug-var-value">
          {v.value}
        </span>
      </button>
      {open && children === null && <div className="pl-8 text-xs text-faint">…</div>}
      {open && children?.map((c, i) => <VariableRow key={`${stopId}-${c.name}-${i}`} v={c} depth={depth + 1} stopId={stopId} />)}
    </div>
  );
}

function Variables({ localsRef, stopId }: { localsRef: number; stopId: number }) {
  const [vars, setVars] = useState<DebugVariable[] | null>(null);
  useEffect(() => {
    let alive = true;
    setVars(null);
    if (!localsRef) return setVars([]);
    void api.debugVariables(localsRef).then((v) => alive && setVars(v));
    return () => {
      alive = false;
    };
  }, [localsRef, stopId]);
  if (vars === null) return <div className="text-xs text-faint">Loading…</div>;
  if (vars.length === 0) return <div className="text-xs text-faint">No local variables.</div>;
  return (
    <div data-testid="debug-variables">
      {vars.map((v, i) => (
        <VariableRow key={`${stopId}-${v.name}-${i}`} v={v} depth={0} stopId={stopId} />
      ))}
    </div>
  );
}

export function DebugPanel({ onRestart }: { onRestart: () => void }) {
  const status = useDebug((s) => s.status);
  const frames = useDebug((s) => s.frames);
  const frameIndex = useDebug((s) => s.frameIndex);
  const stop = useDebug((s) => s.stop);
  const stopId = useDebug((s) => s.stopId);
  const output = useDebug((s) => s.output);
  const outcome = useDebug((s) => s.outcome);
  const error = useDebug((s) => s.error);
  const target = useDebug((s) => s.target);
  const command = useDebug((s) => s.command);
  const stopSession = useDebug((s) => s.stopSession);
  const selectFrame = useDebug((s) => s.selectFrame);
  const close = useDebug((s) => s.close);
  const frame = frames[frameIndex];
  const live = status === 'running' || status === 'paused' || status === 'starting';

  const statusText =
    status === 'starting'
      ? 'Compiling with debug information…'
      : status === 'running'
        ? 'Running…'
        : status === 'paused'
          ? `Paused at line ${frames[0]?.line ?? '?'}${stop?.reason === 'breakpoint' ? ' (breakpoint)' : stop?.reason === 'exception' ? ' – exception' : ''}`
          : 'Finished';

  return (
    <div className="flex h-full flex-col gap-3" data-testid="debug-panel">
      <div className="flex items-center gap-1">
        {CONTROLS.map((c) => {
          const enabled = c.cmd === 'stop' ? live : status === 'paused';
          return (
            <button
              key={c.cmd}
              type="button"
              disabled={!enabled}
              onClick={() => (c.cmd === 'stop' ? stopSession() : command(c.cmd))}
              className={cx(
                'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs disabled:opacity-35',
                c.cmd === 'stop' ? 'text-bad hover:bg-bad/10' : 'text-fg hover:bg-panel-3',
              )}
              title={`${c.label} (${c.key})`}
              data-testid={`debug-${c.cmd}`}
            >
              <span className="w-3 text-center">{c.icon}</span>
              {c.label}
            </button>
          );
        })}
        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted" data-testid="debug-status">
          {(status === 'running' || status === 'starting') && <IconSpinner className="h-3.5 w-3.5" />}
          {statusText}
          {target && ` · Case ${target.caseIndex + 1}`}
        </span>
      </div>

      {stop?.reason === 'exception' && stop.text && (
        <div className="rounded-md bg-bad/10 px-3 py-2 font-mono text-xs text-bad" data-testid="debug-exception">
          {stop.text}
        </div>
      )}

      {status === 'paused' && (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(10rem,1fr)_2fr] gap-3">
          <div className="min-h-0 overflow-auto">
            <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Call stack</div>
            {frames.map((f, i) => (
              <button
                key={`${f.id}-${i}`}
                type="button"
                onClick={() => selectFrame(i)}
                className={cx('flex w-full justify-between gap-2 rounded px-2 py-1 text-left font-mono text-[12px]', i === frameIndex ? 'bg-panel-3 text-fg' : 'text-muted hover:bg-panel-2')}
                data-testid={`debug-frame-${i}`}
              >
                <span className="truncate">{f.name}</span>
                <span className="text-faint">{f.line}</span>
              </button>
            ))}
          </div>
          <div className="min-h-0 overflow-auto">
            <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Variables</div>
            {frame && <Variables localsRef={frame.locals} stopId={stopId * 1000 + frameIndex} />}
          </div>
        </div>
      )}

      {status === 'ended' && (
        <div data-testid="debug-outcome">
          {error ? (
            <>
              <div className="mb-2 text-base font-semibold text-bad">{error.message}</div>
              {error.compileOutput && <ValueBox label="Compiler output" value={error.compileOutput} wrap={false} tone="bad" />}
            </>
          ) : outcome?.kind === 'result' ? (
            <>
              <div className={cx('mb-2 text-base font-semibold', outcome.passed ? 'text-ok' : 'text-bad')} data-testid="debug-verdict">
                {outcome.passed ? 'Correct answer' : 'Wrong answer'}
              </div>
              <ValueBox label="Output" value={outcome.output} tone={outcome.passed ? undefined : 'bad'} testId="debug-output-value" />
              <ValueBox label="Expected" value={outcome.expected} />
            </>
          ) : outcome?.kind === 'error' ? (
            <ValueBox label="Runtime error" value={outcome.message} wrap={false} tone="bad" />
          ) : (
            <div className="text-sm text-muted">The debugger was stopped.</div>
          )}
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={onRestart} className="rounded-md bg-panel-3 px-3 py-1.5 text-xs hover:brightness-110" data-testid="debug-restart">
              Debug again
            </button>
            <button type="button" onClick={close} className="rounded-md px-3 py-1.5 text-xs text-muted hover:bg-panel-3 hover:text-fg" data-testid="debug-close">
              Close
            </button>
          </div>
        </div>
      )}

      {(output || status !== 'ended') && (
        <div className="min-h-16">
          <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Output</div>
          <pre className="max-h-40 overflow-auto rounded-md bg-panel-2 px-3 py-2 font-mono text-[12px] whitespace-pre-wrap" data-testid="debug-program-output">
            {output || <span className="text-faint">Nothing printed yet.</span>}
          </pre>
        </div>
      )}
    </div>
  );
}
