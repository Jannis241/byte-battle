/**
 * The coach: looks at the current code (without running it), says what the approach is,
 * where its weak spot is, and leads towards a good solution one tip at a time.
 */

import { useEffect, useMemo, useState } from 'react';
import { type CoachReport, type CoachResult, buildCoachReport } from '../../../../core/coach/coach';
import type { Lang, ProblemDetail } from '../../../../shared/api';
import { focusEditorLine } from '../../components/CodeEditor';
import { Markdown } from '../../components/Markdown';
import { IconBulb, IconCheck, IconReset, cx } from '../../components/ui';
import { topicOf } from '../../roadmap';
import { href } from '../../router';
import { useApp } from '../../store';

const STATE_CHIP: Record<CoachReport['state'], { label: string; className: string }> = {
  starter: { label: 'Getting started', className: 'bg-panel-3 text-muted' },
  'too-slow': { label: 'Too slow', className: 'bg-bad/15 text-bad' },
  'log-slower': { label: 'Almost there', className: 'bg-warn/15 text-warn' },
  'on-track': { label: 'On track', className: 'bg-ok/15 text-ok' },
  unknown: { label: 'No estimate', className: 'bg-panel-3 text-muted' },
};

const TONE_DOT: Record<string, string> = { bad: 'bg-bad', warn: 'bg-warn', good: 'bg-ok', info: 'bg-accent' };

/** Renders `code` spans and "line N" references (which jump to the line in the editor). */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|line \d+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
          return (
            <code key={i} className="rounded bg-panel-3 px-1 py-px font-mono text-[12px] text-fg">
              {part.slice(1, -1)}
            </code>
          );
        }
        const line = /^line (\d+)$/.exec(part);
        if (line) {
          return (
            <button key={i} type="button" onClick={() => focusEditorLine(Number(line[1]))} className="text-accent hover:underline" title="Show in the editor">
              {part}
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function tipsKey(slug: string) {
  return `bb.coach.tips.${slug}`;
}

export function CoachTab({
  problem,
  lang,
  getCode,
  result,
  onOpenEditorial,
}: {
  problem: ProblemDetail;
  lang: Lang;
  getCode: () => string;
  /** The latest run or submission, if any. */
  result?: CoachResult;
  onOpenEditorial: () => void;
}) {
  const [version, setVersion] = useState(0);
  const [tips, setTips] = useState(() => Number(localStorage.getItem(tipsKey(problem.slug)) ?? 0));
  const [checklistOpen, setChecklistOpen] = useState(false);
  const topics = useApp((s) => s.roadmap);
  const topic = topicOf(topics, problem.slug);

  useEffect(() => setTips(Number(localStorage.getItem(tipsKey(problem.slug)) ?? 0)), [problem.slug]);
  useEffect(() => {
    if (result && (result.verdict === 'wrong_answer' || result.verdict === 'runtime_error')) setChecklistOpen(true);
  }, [result]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const report = useMemo(() => buildCoachReport(problem, lang, getCode(), result), [problem, lang, result, version]);

  const ladder: { title: string; body: string }[] = [
    { title: 'The coach asks', body: report.question },
    ...problem.hints.map((h, i) => ({ title: `Hint ${i + 1}`, body: h })),
  ];
  const reveal = (n: number) => {
    setTips(n);
    localStorage.setItem(tipsKey(problem.slug), String(n));
  };
  const shown = Math.max(1, Math.min(tips, ladder.length));
  const chip = STATE_CHIP[report.state];

  return (
    <div className="px-5 py-4" data-testid="coach">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-base font-semibold">Coach</h2>
        <span className={cx('rounded-full px-2 py-0.5 text-xs font-medium', chip.className)} data-testid="coach-state">
          {chip.label}
        </span>
        <button
          type="button"
          onClick={() => setVersion((v) => v + 1)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs text-muted hover:border-accent/60 hover:text-fg"
          data-testid="coach-check"
          title="Look at the code in the editor again"
        >
          <IconReset className="h-3.5 w-3.5" /> Check my code
        </button>
      </div>
      <p className="mb-4 text-[15px] leading-snug font-medium" data-testid="coach-headline">
        {report.headline}
      </p>

      <div className="mb-5 space-y-2.5">
        {report.points.map((pt, i) => (
          <div key={i} className="rounded-lg border border-line bg-panel-2 px-3.5 py-2.5" data-testid="coach-point">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className={cx('h-1.5 w-1.5 flex-none rounded-full', TONE_DOT[pt.tone])} />
              <RichText text={pt.title} />
            </div>
            <div className="mt-1 pl-3.5 text-[13px] leading-relaxed text-muted">
              <RichText text={pt.text} />
            </div>
          </div>
        ))}
      </div>

      <h3 className="mb-2 text-sm font-semibold">Next step</h3>
      <ol className="mb-5 space-y-2" data-testid="coach-tips">
        {ladder.slice(0, shown).map((tip, i) => (
          <li key={i} className="flex gap-3 rounded-lg border border-line px-3.5 py-2.5" data-testid={`coach-tip-${i + 1}`}>
            <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">{i + 1}</span>
            <div className="min-w-0 text-[13px] leading-relaxed">
              <div className="mb-0.5 text-xs font-medium text-faint uppercase">{tip.title}</div>
              <Markdown text={tip.body} className="text-[13px]" />
            </div>
          </li>
        ))}
        {shown < ladder.length ? (
          <li>
            <button
              type="button"
              onClick={() => reveal(shown + 1)}
              className="inline-flex items-center gap-2 rounded-md px-1 py-1 text-sm text-accent hover:underline"
              data-testid="coach-next-tip"
            >
              <IconBulb className="text-warn" /> Still stuck? Show the next tip ({shown}/{ladder.length})
            </button>
          </li>
        ) : (
          report.aim && (
            <li className="flex gap-3 rounded-lg border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-[13px]" data-testid="coach-aim">
              <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">{ladder.length + 1}</span>
              <div>
                The editorial explains <span className="font-medium">Approach {report.aim.index}: {report.aim.title}</span>
                {report.aim.time && <span className="text-muted"> ({report.aim.time})</span>}.{' '}
                <button type="button" onClick={onOpenEditorial} className="text-accent hover:underline" data-testid="coach-open-editorial">
                  Read it →
                </button>
              </div>
            </li>
          )
        )}
      </ol>

      {report.checklist.length > 0 && (
        <div className="mb-5 rounded-lg border border-line">
          <button
            type="button"
            onClick={() => setChecklistOpen((o) => !o)}
            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm font-medium"
            data-testid="coach-checklist-toggle"
          >
            <IconCheck className="h-3.5 w-3.5 text-muted" /> Common mistakes to check
            <span className={cx('ml-auto text-xs text-muted transition', checklistOpen && 'rotate-90')}>›</span>
          </button>
          {checklistOpen && (
            <ul className="space-y-1.5 border-t border-line px-3.5 py-2.5 text-[13px] text-muted" data-testid="coach-checklist">
              {report.checklist.map((m, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-faint">□</span>
                  <span>
                    <RichText text={m} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {topic?.guide && (
        <a href={href({ name: 'guide', id: topic.guide })} className="text-sm text-accent hover:underline" data-testid="coach-guide">
          Learn the pattern: {topic.title} guide →
        </a>
      )}
      <p className="mt-4 text-[11px] text-faint">The coach reads your code without running it, so its estimate can be off. The judge and “Analyze complexity” after an accepted submission measure the real thing.</p>
    </div>
  );
}

/** A one-line summary for the result view, with a link to the coach. */
export function CoachCallout({ report, onOpen }: { report: CoachReport; onOpen: () => void }) {
  if (report.state === 'starter' || report.state === 'unknown') return null;
  const tone = report.state === 'too-slow' ? 'border-bad/40 bg-bad/10' : report.state === 'log-slower' ? 'border-warn/40 bg-warn/10' : 'border-line bg-panel-2';
  return (
    <button type="button" onClick={onOpen} className={cx('mb-4 flex w-full items-center gap-3 rounded-lg border px-4 py-2.5 text-left text-sm hover:brightness-110', tone)} data-testid="coach-callout">
      <IconBulb className="flex-none text-warn" />
      <span className="min-w-0 flex-1">
        <span className="font-medium">Coach: </span>
        {report.headline}
      </span>
      <span className="flex-none text-accent">Open →</span>
    </button>
  );
}
