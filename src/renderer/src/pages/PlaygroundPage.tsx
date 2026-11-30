/** Playground: write and run a whole program with your own input. */

import { useEffect, useRef, useState } from 'react';
import { LANG_LABEL, LANGS } from '../../../core/lang';
import type { Lang, ProgramResponse } from '../../../shared/api';
import { api, errorMessage, isMac } from '../api';
import { CodeEditor } from '../components/CodeEditor';
import { SplitPane } from '../components/SplitPane';
import { Button, IconPlay, IconSpinner, Select, ValueBox, cx, formatMemory } from '../components/ui';
import { getModel } from '../monaco';
import { useApp } from '../store';

const SLUG = 'playground';

const TEMPLATES: Record<Lang, string> = {
  python: `import sys


def main() -> None:
    data = sys.stdin.read().split()
    numbers = [int(x) for x in data]
    print("sum:", sum(numbers))


main()
`,
  rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let sum: i64 = input.split_whitespace().map(|x| x.parse::<i64>().unwrap()).sum();
    println!("sum: {}", sum);
}
`,
  c: `#include <stdio.h>

int main(void) {
    long long x, sum = 0;
    while (scanf("%lld", &x) == 1) sum += x;
    printf("sum: %lld\\n", sum);
    return 0;
}
`,
};

const STATUS_TEXT: Record<ProgramResponse['status'], string> = {
  ok: 'Finished',
  compile_error: 'Compile Error',
  runtime_error: 'Runtime Error',
  time_limit_exceeded: 'Time Limit Exceeded',
  memory_limit_exceeded: 'Memory Limit Exceeded',
  output_limit_exceeded: 'Output Limit Exceeded',
  internal_error: 'Internal Error',
};

export function PlaygroundPage() {
  const settings = useApp((s) => s.settings);
  const [lang, setLang] = useState<Lang>(() => {
    const stored = localStorage.getItem('bb.playground.lang');
    return (LANGS as readonly string[]).includes(stored ?? '') ? (stored as Lang) : settings.defaultLang;
  });
  const [initial, setInitial] = useState<Record<Lang, string> | null>(null);
  const [stdin, setStdin] = useState(() => localStorage.getItem('bb.playground.stdin') ?? '1 2 3');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ProgramResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveLater = (code: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void api.saveDraft(SLUG, lang, code), 500);
  };

  useEffect(() => {
    void Promise.all(LANGS.map((l) => api.loadDraft(SLUG, l))).then((drafts) =>
      setInitial(Object.fromEntries(LANGS.map((l, i) => [l, drafts[i] ?? TEMPLATES[l]])) as Record<Lang, string>),
    );
  }, []);

  const run = async () => {
    if (!initial || busy) return;
    const code = getModel(SLUG, lang, initial[lang]).getValue();
    void api.saveDraft(SLUG, lang, code);
    localStorage.setItem('bb.playground.stdin', stdin);
    setBusy(true);
    setError(null);
    try {
      setResult(await api.runProgram({ lang, code, stdin }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!initial) return null;
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-11 flex-none items-center gap-2 px-3">
        <span className="text-sm font-semibold">Playground</span>
        <Select<Lang>
          value={lang}
          onChange={(l) => {
            localStorage.setItem('bb.playground.lang', l);
            setLang(l);
          }}
          options={LANGS.map((l) => ({ value: l, label: LANG_LABEL[l] }))}
          testId="playground-lang"
          className="py-1"
        />
        <span className="text-xs text-faint">A whole program: read from stdin, print to stdout. Time limit 10 s.</span>
        <Button onClick={() => void run()} variant="success" disabled={busy} className="ml-auto" title={`Run (${isMac ? '⌘' : 'Ctrl'} + ')`} testId="playground-run">
          {busy ? <IconSpinner /> : <IconPlay />}
          Run
        </Button>
      </div>
      <div className="min-h-0 flex-1 px-1.5 pb-1.5">
        <SplitPane
          direction="horizontal"
          initial={0.6}
          min={0.3}
          storageKey="playground"
          first={
            <div className="h-full overflow-hidden rounded-lg bg-panel">
              <CodeEditor
                slug={SLUG}
                lang={lang}
                initial={initial[lang]}
                fontSize={settings.fontSize}
                theme={settings.theme}
                vimMode={settings.vimMode}
                languageServer={false}
                onChange={saveLater}
                onRun={() => void run()}
                onSubmit={() => void run()}
              />
            </div>
          }
          second={
            <div className="flex h-full flex-col gap-3 overflow-y-auto rounded-lg bg-panel p-4">
              <div>
                <div className="mb-1 text-xs text-muted">Input (stdin)</div>
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  className="h-32 w-full resize-y rounded-md border border-line bg-panel-2 p-2.5 font-mono text-[13px] outline-none focus:border-accent"
                  data-testid="playground-stdin"
                />
              </div>
              {error && <div className="text-sm text-bad">{error}</div>}
              {result && (
                <div data-testid="playground-result">
                  <div className="mb-2 flex items-baseline gap-3">
                    <span className={cx('text-base font-semibold', result.status === 'ok' ? 'text-ok' : 'text-bad')} data-testid="playground-status">
                      {STATUS_TEXT[result.status]}
                    </span>
                    {result.wallMs !== undefined && result.status !== 'compile_error' && (
                      <span className="text-xs text-muted">
                        {result.wallMs} ms · {formatMemory(result.memoryKb)}
                        {result.exitCode !== null && result.exitCode !== 0 && ` · exit code ${result.exitCode}`}
                      </span>
                    )}
                  </div>
                  {result.compileOutput && <ValueBox label="Compiler output" value={result.compileOutput} wrap={false} tone="bad" />}
                  {result.message && result.status !== 'ok' && result.status !== 'compile_error' && <div className="mb-3 text-sm text-bad">{result.message}</div>}
                  {result.status !== 'compile_error' && <ValueBox label="Output (stdout)" value={result.stdout || '(nothing)'} testId="playground-stdout" />}
                  {result.stderr && <ValueBox label="Errors (stderr)" value={result.stderr} tone="bad" wrap={false} testId="playground-stderr" />}
                </div>
              )}
            </div>
          }
        />
      </div>
    </div>
  );
}
