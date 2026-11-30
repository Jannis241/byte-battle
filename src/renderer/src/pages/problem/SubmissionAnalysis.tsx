/**
 * Analysis of an accepted submission: runtime and memory next to the reference
 * solutions (measured on this computer), and the estimated complexity.
 */

import { useEffect, useState } from 'react';
import { fitValue } from '../../../../core/complexity';
import { LANG_LABEL } from '../../../../core/lang';
import type { ComplexityAnalysis, ComplexityView, SubmissionDetail, SubmissionInsights } from '../../../../shared/api';
import { api, errorMessage } from '../../api';
import { GrowthChart, LANG_COLOR, type StripMark, StripChart, byteTicks, formatBytes, formatNs } from '../../components/charts';
import { Button, IconSpinner, cx, formatMemory, formatRuntime } from '../../components/ui';

function ratioText(mine: number, ref: number): string {
  const r = mine / ref;
  if (r < 0.9) return `${(1 / r).toFixed(1)}× faster than`;
  if (r <= 1.1) return 'about as fast as';
  return `${r.toFixed(1)}× slower than`;
}

function Comparison({ s, insights }: { s: SubmissionDetail; insights: SubmissionInsights }) {
  const sameLang = insights.references.find((r) => r.lang === s.lang && r.verdict === 'accepted');
  const build = (kind: 'runtime' | 'memory'): StripMark[] => {
    const get = (x: { runtimeMs: number | null; memoryKb: number | null }) => (kind === 'runtime' ? x.runtimeMs : x.memoryKb);
    const fmt = (v: number) => (kind === 'runtime' ? formatRuntime(v) : formatMemory(v));
    const marks: StripMark[] = [];
    for (const r of insights.references) {
      const v = get(r);
      if (r.verdict !== 'accepted' || v === null) continue;
      marks.push({
        key: `ref-${r.lang}`,
        value: v,
        color: LANG_COLOR[r.lang],
        shape: 'diamond',
        tooltip: (
          <>
            <div className="font-medium">Reference solution · {LANG_LABEL[r.lang]}</div>
            <div className="text-muted">{fmt(v)}</div>
          </>
        ),
      });
    }
    for (const h of insights.history) {
      const v = get(h);
      if (h.id === s.id || v === null) continue;
      marks.push({
        key: `h-${h.id}`,
        value: v,
        color: LANG_COLOR[h.lang],
        shape: 'ring',
        tooltip: (
          <>
            <div className="font-medium">Your earlier submission · {LANG_LABEL[h.lang]}</div>
            <div className="text-muted">
              {fmt(v)} · {new Date(h.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
          </>
        ),
      });
    }
    const mine = get(s);
    if (mine !== null) {
      marks.push({
        key: 'me',
        value: mine,
        color: LANG_COLOR[s.lang],
        shape: 'dot',
        label: 'You',
        tooltip: (
          <>
            <div className="font-medium">This submission · {LANG_LABEL[s.lang]}</div>
            <div className="text-muted">{fmt(mine)}</div>
          </>
        ),
      });
    }
    return marks;
  };

  const langs = [...new Set([...insights.references.map((r) => r.lang), ...insights.history.map((h) => h.lang)])];
  return (
    <div className="mb-5" data-testid="submission-comparison">
      {sameLang?.runtimeMs && s.runtimeMs !== null && (
        <p className="mb-2 text-sm" data-testid="reference-ratio">
          Your runtime is <span className="font-semibold">{ratioText(s.runtimeMs, sameLang.runtimeMs)}</span> the {LANG_LABEL[s.lang]} reference solution
          <span className="text-muted"> ({formatRuntime(sameLang.runtimeMs)}, measured on this computer).</span>
        </p>
      )}
      <div className="rounded-lg bg-panel-2 px-3 pt-2 pb-1">
        <div className="text-xs text-muted">Runtime</div>
        <StripChart marks={build('runtime')} format={(v) => formatRuntime(v)} testId="runtime-strip" />
        <div className="text-xs text-muted">Memory (whole process)</div>
        <StripChart marks={build('memory')} format={(v) => formatBytes(v * 1024)} ticks={byteTicks(1024)} testId="memory-strip" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        {langs.map((l) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLOR[l] }} />
            {LANG_LABEL[l]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rotate-45 bg-muted" /> reference
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-muted" /> your earlier submissions
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-muted" /> this submission
        </span>
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted hover:text-fg">Show the values</summary>
        <table className="mt-2 w-full">
          <thead className="text-left text-faint">
            <tr>
              <th className="py-1 font-normal">Solution</th>
              <th className="font-normal">Runtime</th>
              <th className="font-normal">Memory</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-t border-line">
              <td className="py-1">This submission ({LANG_LABEL[s.lang]})</td>
              <td>{formatRuntime(s.runtimeMs)}</td>
              <td>{formatMemory(s.memoryKb)}</td>
            </tr>
            {insights.references.map((r) => (
              <tr key={r.lang} className="border-t border-line">
                <td className="py-1">Reference ({LANG_LABEL[r.lang]})</td>
                <td>{r.verdict === 'accepted' ? formatRuntime(r.runtimeMs) : 'failed'}</td>
                <td>{r.verdict === 'accepted' ? formatMemory(r.memoryKb) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

const CONFIDENCE_TEXT = { high: 'clear', medium: 'likely', low: 'uncertain' };

function ComplexityBlock({
  title,
  mine,
  reference,
  format,
  floor,
  ticks,
  testId,
}: {
  title: string;
  mine: ComplexityView;
  reference: ComplexityView | null | undefined;
  format: (v: number) => string;
  floor: number;
  ticks?: (min: number, max: number) => number[];
  testId: string;
}) {
  const curve = (v: ComplexityView) => (v.fit ? (n: number) => fitValue(v.fit!, n) : undefined);
  const tiny = Math.max(...mine.samples.map((p) => p.value), 0) < floor;
  return (
    <div className="rounded-lg bg-panel-2 px-4 py-3" data-testid={testId}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-xs text-muted">{title}</div>
        <div className="text-xs text-faint">{mine.label && `${CONFIDENCE_TEXT[mine.confidence]}`}</div>
      </div>
      <div className="mt-0.5 flex items-baseline gap-3">
        <span className="font-mono text-xl font-semibold" data-testid={`${testId}-label`}>
          {mine.label ?? '?'}
        </span>
        {reference?.label && <span className="text-sm text-muted">reference: {reference.label}</span>}
      </div>
      {mine.note && <div className="mt-1 text-xs text-muted">{mine.note}</div>}
      {tiny ? (
        <div className="mt-2 text-xs text-muted">Hardly any extra memory was measured at any size.</div>
      ) : (
        <>
          <div className="mt-2 flex gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--series-1)' }} /> Your solution
            </span>
            {reference && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--series-2)' }} /> Reference
              </span>
            )}
          </div>
          <GrowthChart
            floor={floor}
            format={format}
            {...(ticks ? { ticks } : {})}
            series={[
              { name: 'Your solution', color: 'var(--series-1)', points: mine.samples, curve: curve(mine) },
              ...(reference ? [{ name: 'Reference', color: 'var(--series-2)', points: reference.samples, curve: curve(reference) }] : []),
            ]}
          />
        </>
      )}
    </div>
  );
}

function Complexity({ s }: { s: SubmissionDetail }) {
  const [analysis, setAnalysis] = useState<ComplexityAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setAnalysis(null);
    void api.cachedAnalysis(s.id).then((a) => alive && setAnalysis(a));
    return () => {
      alive = false;
    };
  }, [s.id]);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setAnalysis(await api.analyzeSubmission(s.id));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="complexity">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Complexity</h3>
        <Button onClick={() => void run()} disabled={busy} testId="analyze-button" className="py-1 text-xs">
          {busy && <IconSpinner className="h-3.5 w-3.5" />}
          {busy ? 'Measuring…' : analysis ? 'Measure again' : 'Analyze complexity'}
        </Button>
      </div>
      {!analysis && !busy && !error && (
        <p className="text-xs text-muted">
          Runs your code on inputs of growing size and estimates how time and memory grow. Takes a few seconds; the reference solution is
          measured the same way for comparison.
        </p>
      )}
      {busy && !analysis && <p className="text-xs text-muted">Measuring at up to 10 input sizes…</p>}
      {error && <p className="text-xs text-bad">{error}</p>}
      {analysis && (
        <div className={cx('space-y-3', busy && 'opacity-50')}>
          <ComplexityBlock title="Time" mine={analysis.time} reference={analysis.reference?.time} format={formatNs} floor={2_000} testId="complexity-time" />
          {analysis.memory && (
            <ComplexityBlock
              title="Extra memory during the call (heap, including the returned value)"
              mine={analysis.memory}
              reference={analysis.reference?.memory}
              format={formatBytes}
              ticks={byteTicks()}
              floor={1_024}
              testId="complexity-memory"
            />
          )}
          {analysis.notes.map((n) => (
            <p key={n} className="text-xs text-warn">
              {n}
            </p>
          ))}
          <p className="text-[11px] text-faint">
            Estimated from measurements on this computer, not a proof. Stack memory (recursion) is not counted{analysis.memory ? '' : '; memory is measured only for single function calls, not for design classes'}.
          </p>
        </div>
      )}
    </div>
  );
}

export function SubmissionAnalysis({ s }: { s: SubmissionDetail }) {
  const [insights, setInsights] = useState<SubmissionInsights | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setInsights(null);
    setError(null);
    api
      .submissionInsights(s.id)
      .then((i) => alive && setInsights(i))
      .catch((e: unknown) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [s.id]);
  return (
    <div className="mt-2 mb-5" data-testid="submission-analysis">
      {insights ? (
        <Comparison s={s} insights={insights} />
      ) : error ? (
        <p className="mb-4 text-xs text-bad">{error}</p>
      ) : (
        <div className="mb-4 flex items-center gap-2 text-xs text-muted">
          <IconSpinner className="h-3.5 w-3.5" /> Measuring the reference solutions on this computer…
        </div>
      )}
      <Complexity s={s} />
    </div>
  );
}
