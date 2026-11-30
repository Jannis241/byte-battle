/** Mock interviews: timed sets of problems with solutions locked, evaluated at the end. */

import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { MockConfig, MockSession } from '../../../shared/api';
import { formatClock, useNow } from '../collab/BattleBar';
import { Button, DifficultyText, IconCheck, Select, cx, timeAgo } from '../components/ui';
import { useMock } from '../mock';
import { navigate } from '../router';
import { useApp } from '../store';

const card = 'rounded-xl border border-line bg-panel p-5';

function useProblem(slug: string) {
  return useApp((s) => s.problems.find((p) => p.slug === slug));
}

function ProblemRow({ slug, index, mock }: { slug: string; index: number; mock: MockSession }) {
  const p = useProblem(slug);
  const result = mock.results?.find((r) => r.slug === slug);
  const running = mock.finishedAt === null;
  return (
    <div className="flex items-center gap-4 border-t border-line py-3 first:border-t-0" data-testid={`mock-problem-${index + 1}`}>
      <span className="w-6 text-sm text-faint">{index + 1}.</span>
      <div className="min-w-0 flex-1">
        <div className="font-medium">{running ? `Problem ${index + 1}` : p ? `${p.id}. ${p.title}` : slug}</div>
        {p && <DifficultyText difficulty={p.difficulty} className="text-xs" />}
      </div>
      {result && (
        <span className={cx('text-sm', result.solved ? 'text-ok' : 'text-bad')}>
          {result.solved
            ? `Solved after ${formatClock(result.solvedAfterMs ?? 0)} (${result.attempts} submission${result.attempts === 1 ? '' : 's'}${result.lang ? `, ${LANG_LABEL[result.lang]}` : ''})`
            : result.attempts > 0
              ? `Not solved (${result.attempts} submission${result.attempts === 1 ? '' : 's'})`
              : 'Not attempted'}
        </span>
      )}
      {running ? (
        <Button variant="primary" onClick={() => navigate({ name: 'problem', slug })} testId={`mock-open-${index + 1}`}>
          Open
        </Button>
      ) : (
        <Button variant="ghost" onClick={() => navigate({ name: 'problem', slug })}>
          View problem
        </Button>
      )}
    </div>
  );
}

function Running({ mock }: { mock: MockSession }) {
  const finish = useMock((s) => s.finish);
  const now = useNow();
  const left = mock.endsAt - now;
  return (
    <div className={card} data-testid="mock-running">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold">Mock interview in progress</h2>
          <p className="mt-1 text-sm text-muted">Editorials, hints and earlier submissions are hidden. Your drafts are not touched.</p>
        </div>
        <div className="text-right">
          <div className={cx('font-mono text-3xl tabular-nums', left < 5 * 60_000 ? 'text-bad' : 'text-fg')} data-testid="mock-timer">
            {formatClock(left)}
          </div>
          <div className="text-xs text-faint">left</div>
        </div>
      </div>
      <div className="mt-4">
        {mock.slugs.map((slug, i) => (
          <ProblemRow key={slug} slug={slug} index={i} mock={mock} />
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <Button onClick={() => void finish()} testId="mock-finish">
          Finish and evaluate
        </Button>
      </div>
    </div>
  );
}

function Result({ mock }: { mock: MockSession }) {
  const solved = mock.results?.filter((r) => r.solved).length ?? 0;
  const total = mock.slugs.length;
  const used = (mock.finishedAt ?? mock.endsAt) - mock.startedAt;
  const verdict = solved === total ? 'Strong hire' : solved > 0 ? 'Lean hire' : 'No hire';
  return (
    <div className={card} data-testid="mock-result">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted">Result</div>
          <h2 className={cx('text-2xl font-semibold', solved === total ? 'text-ok' : solved > 0 ? 'text-warn' : 'text-bad')} data-testid="mock-verdict">
            {verdict}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {solved} of {total} solved · {formatClock(used)} of {mock.config.minutes}:00 used
          </p>
        </div>
      </div>
      <div className="mt-4">
        {mock.slugs.map((slug, i) => (
          <ProblemRow key={slug} slug={slug} index={i} mock={mock} />
        ))}
      </div>
    </div>
  );
}

function Setup() {
  const start = useMock((s) => s.start);
  const error = useMock((s) => s.error);
  const [config, setConfig] = useState<MockConfig>({ count: 2, difficulty: 'mixed', minutes: 45 });
  const field = (label: string, control: React.ReactNode) => (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      {control}
    </label>
  );
  return (
    <div className={card}>
      <h2 className="text-lg font-semibold">New mock interview</h2>
      <p className="mt-1 text-sm text-muted">
        Random problems you have not solved yet, against the clock, without editorials or hints – like a real interview. At the end you get an
        evaluation.
      </p>
      <div className="mt-4 max-w-md space-y-3">
        {field(
          'Problems',
          <Select<string>
            value={String(config.count)}
            onChange={(v) => setConfig({ ...config, count: Number(v) as MockConfig['count'] })}
            options={[1, 2, 3].map((n) => ({ value: String(n), label: String(n) }))}
            testId="mock-count"
          />,
        )}
        {field(
          'Difficulty',
          <Select<MockConfig['difficulty']>
            value={config.difficulty}
            onChange={(difficulty) => setConfig({ ...config, difficulty })}
            options={[
              { value: 'mixed', label: 'Mixed (easy → hard)' },
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
            testId="mock-difficulty"
          />,
        )}
        {field(
          'Time',
          <Select<string>
            value={String(config.minutes)}
            onChange={(v) => setConfig({ ...config, minutes: Number(v) })}
            options={[20, 30, 45, 60, 90].map((m) => ({ value: String(m), label: `${m} min` }))}
            testId="mock-minutes"
          />,
        )}
      </div>
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
      <Button variant="primary" className="mt-5" onClick={() => void start(config)} testId="mock-start">
        Start mock interview
      </Button>
    </div>
  );
}

export function MockPage() {
  const current = useMock((s) => s.current);
  const history = useMock((s) => s.history);
  const load = useMock((s) => s.load);
  const [showSetup, setShowSetup] = useState(false);
  useEffect(() => {
    void load();
  }, [load]);
  const running = current && current.finishedAt === null;
  const finished = history.filter((h) => h.finishedAt !== null);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="mb-5 text-2xl font-semibold tracking-tight">Mock interviews</h1>
        {running ? (
          <Running mock={current} />
        ) : current && !showSetup ? (
          <>
            <Result mock={current} />
            <Button variant="primary" className="mt-4" onClick={() => setShowSetup(true)} testId="mock-new">
              Start another one
            </Button>
          </>
        ) : (
          <Setup />
        )}
        {finished.length > 0 && (
          <div className="mt-8" data-testid="mock-history">
            <h2 className="mb-2 text-base font-semibold">Earlier mock interviews</h2>
            <div className="overflow-hidden rounded-xl border border-line">
              <table className="w-full text-sm">
                <tbody>
                  {finished.slice(0, 20).map((m) => {
                    const solved = m.results?.filter((r) => r.solved).length ?? 0;
                    return (
                      <tr key={m.id} className="border-t border-line first:border-t-0">
                        <td className="px-4 py-2">
                          <span className={cx('inline-flex items-center gap-1', solved === m.slugs.length ? 'text-ok' : 'text-muted')}>
                            {solved === m.slugs.length && <IconCheck className="h-3.5 w-3.5" />}
                            {solved} / {m.slugs.length} solved
                          </span>
                        </td>
                        <td className="text-muted capitalize">{m.config.difficulty}</td>
                        <td className="text-muted">{m.config.minutes} min</td>
                        <td className="px-4 text-right text-faint">{timeAgo(m.startedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
