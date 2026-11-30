import { type ReactNode, useState } from 'react';
import type { RunResponse } from '../../../../shared/api';
import { IconPlus, IconReset, IconSpinner, IconX, Tabs, ValueBox, VerdictText, cx, formatRuntime } from '../../components/ui';
import { CaseDetails } from './SubmissionView';

export type ConsoleTab = 'testcase' | 'result' | 'debug';

export type RunState =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'done'; response: RunResponse; id: number }
  | { status: 'error'; message: string };

export const MAX_CASES = 10;

function CaseChips({
  count,
  active,
  onSelect,
  onRemove,
  onAdd,
  marks,
}: {
  count: number;
  active: number;
  onSelect: (i: number) => void;
  onRemove?: (i: number) => void;
  onAdd?: () => void;
  marks?: ('passed' | 'failed' | 'error' | 'not_run')[];
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      {Array.from({ length: count }, (_, i) => {
        const mark = marks?.[i];
        return (
          <div key={i} className="group relative">
            <button
              type="button"
              onClick={() => onSelect(i)}
              data-testid={`case-chip-${i + 1}`}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[13px]',
                i === active ? 'bg-panel-3 text-fg' : 'text-muted hover:bg-panel-2',
              )}
            >
              {mark && (
                <span
                  className={cx(
                    'h-1.5 w-1.5 rounded-full',
                    mark === 'passed' ? 'bg-ok' : mark === 'not_run' ? 'bg-faint' : 'bg-bad',
                  )}
                />
              )}
              Case {i + 1}
            </button>
            {onRemove && count > 1 && (
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="absolute -top-1.5 -right-1.5 hidden rounded-full bg-panel-3 p-0.5 text-muted group-hover:block hover:text-fg"
                title="Remove case"
              >
                <IconX className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}
      {onAdd && count < MAX_CASES && (
        <button type="button" onClick={onAdd} className="rounded-md p-1 text-muted hover:bg-panel-2 hover:text-fg" title="Add case" data-testid="add-case">
          <IconPlus />
        </button>
      )}
    </div>
  );
}

function ResultView({ state }: { state: RunState }) {
  // start on the first case that did not pass
  const [active, setActive] = useState(() =>
    state.status === 'done' && state.response.kind === 'result' ? Math.max(0, state.response.cases.findIndex((c) => c.status !== 'passed')) : 0,
  );
  if (state.status === 'idle') return <div className="py-6 text-center text-muted">Run your code to see the result here.</div>;
  if (state.status === 'running') {
    return (
      <div className="flex items-center justify-center gap-2 py-6 text-muted" data-testid="running">
        <IconSpinner /> Running…
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="rounded-md bg-bad/10 px-3 py-2 text-sm text-bad" data-testid="run-error">
        {state.message}
      </div>
    );
  }
  const r = state.response;
  if (r.kind === 'invalid_input') {
    return (
      <div className="rounded-md bg-bad/10 px-3 py-2 text-sm text-bad" data-testid="invalid-input">
        Case {r.index + 1}: {r.message}
      </div>
    );
  }
  const idx = Math.min(active, r.cases.length - 1);
  const shown = r.cases[idx];
  return (
    <div data-testid="run-result">
      <div className="mb-3 flex items-baseline gap-3">
        <VerdictText verdict={r.verdict} className="text-lg" />
        {r.runtimeMs !== undefined && <span className="text-sm text-muted">Runtime: {formatRuntime(r.runtimeMs)}</span>}
      </div>
      {r.compileOutput !== undefined ? (
        <ValueBox label="Compiler output" wrap={false} value={r.compileOutput} tone="bad" testId="compile-output" />
      ) : (
        <>
          {r.message && <ValueBox label="Message" wrap={false} value={r.message} tone="bad" testId="run-message" />}
          <CaseChips count={r.cases.length} active={idx} onSelect={setActive} marks={r.cases.map((c) => c.status)} />
          {shown && shown.status !== 'not_run' && <CaseDetails c={shown} testIdPrefix="result" />}
          {shown && shown.status === 'not_run' && <div className="text-sm text-muted">This case did not run because an earlier case failed.</div>}
        </>
      )}
    </div>
  );
}

export function ConsolePanel({
  fieldNames,
  cases,
  onCasesChange,
  onResetCases,
  tab,
  onTabChange,
  runState,
  active,
  onActiveChange: setActive,
  debug,
}: {
  fieldNames: string[];
  cases: string[][];
  onCasesChange: (cases: string[][]) => void;
  onResetCases: () => void;
  tab: ConsoleTab;
  onTabChange: (t: ConsoleTab) => void;
  runState: RunState;
  /** The selected test case (it is also the one the debugger runs). */
  active: number;
  onActiveChange: (i: number | ((prev: number) => number)) => void;
  /** The debugger panel, when a session exists. */
  debug?: ReactNode;
}) {
  const idx = Math.min(active, cases.length - 1);

  const setField = (field: number, text: string) => {
    onCasesChange(cases.map((c, i) => (i === idx ? c.map((v, j) => (j === field ? text : v)) : c)));
  };

  return (
    <div className="flex h-full flex-col rounded-lg bg-panel" data-testid="console">
      <Tabs
        tabs={[
          { id: 'testcase', label: 'Testcase', testId: 'tab-testcase' },
          { id: 'result', label: 'Test Result', testId: 'tab-result' },
          ...(debug ? [{ id: 'debug' as const, label: 'Debugger', testId: 'tab-debug' }] : []),
        ]}
        active={tab}
        onChange={onTabChange}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {tab === 'testcase' ? (
          <div data-testid="testcase-editor">
            <div className="flex items-start justify-between">
              <CaseChips
                count={cases.length}
                active={idx}
                onSelect={setActive}
                onAdd={() => {
                  onCasesChange([...cases, [...cases[idx]!]]);
                  setActive(cases.length);
                }}
                onRemove={(i) => {
                  onCasesChange(cases.filter((_, k) => k !== i));
                  setActive((a) => Math.max(0, a >= i ? a - 1 : a));
                }}
              />
              <button type="button" onClick={onResetCases} className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg" title="Reset to the examples">
                <IconReset className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
            {fieldNames.map((name, j) => (
              <label key={name} className="mb-3 block">
                <div className="mb-1 font-mono text-xs text-muted">{name} =</div>
                <textarea
                  value={cases[idx]?.[j] ?? ''}
                  onChange={(e) => setField(j, e.target.value)}
                  spellCheck={false}
                  rows={Math.min(6, Math.max(1, Math.ceil((cases[idx]?.[j]?.length ?? 0) / 80)))}
                  className="w-full resize-y rounded-md border border-transparent bg-panel-2 px-3 py-2 font-mono text-[13px] outline-none focus:border-accent"
                  data-testid={`field-${name}`}
                />
              </label>
            ))}
          </div>
        ) : tab === 'debug' && debug ? (
          debug
        ) : (
          <ResultView key={runState.status === 'done' ? runState.id : runState.status} state={runState} />
        )}
      </div>
    </div>
  );
}
