import { useState } from 'react';
import { LANG_LABEL } from '../../../../core/lang';
import { TAGS, type TagId } from '../../../../core/tags';
import type { ProblemDetail } from '../../../../shared/api';
import { Markdown } from '../../components/Markdown';
import { DifficultyBadge, IconBulb, IconCheck, TagChip, cx } from '../../components/ui';

function splitConstraints(md: string): [string, string] {
  const i = md.indexOf('**Constraints:**');
  return i < 0 ? [md, ''] : [md.slice(0, i), md.slice(i)];
}

/**
 * Who may see which hints: everyone (alone), nobody (battle), or – in interview mode –
 * the candidate only those the interviewer revealed.
 */
export type HintAccess =
  | { kind: 'all' }
  | { kind: 'hidden' }
  | { kind: 'candidate'; revealed: number[] }
  | { kind: 'interviewer'; revealed: number[]; onReveal: (index: number) => void };

function Hint({ index, text, access }: { index: number; text: string; access: HintAccess }) {
  const [open, setOpen] = useState(false);
  const locked = access.kind === 'candidate' && !access.revealed.includes(index);
  const revealed = access.kind === 'interviewer' && access.revealed.includes(index);
  return (
    <div className="border-t border-line">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => !locked && setOpen((o) => !o)}
          disabled={locked}
          className="flex flex-1 items-center gap-2 py-2.5 text-left text-sm text-muted hover:text-fg disabled:cursor-not-allowed disabled:hover:text-muted"
          data-testid={`hint-${index + 1}`}
        >
          <IconBulb className={locked ? 'text-faint' : 'text-warn'} />
          Hint {index + 1}
          {locked && <span className="text-xs text-faint">· the interviewer can reveal it</span>}
          {!locked && <span className={cx('ml-auto text-xs transition', open && 'rotate-90')}>›</span>}
        </button>
        {access.kind === 'interviewer' && (
          <button
            type="button"
            disabled={revealed}
            onClick={() => access.onReveal(index)}
            className="rounded-md px-2 py-1 text-xs text-accent hover:bg-accent-soft disabled:text-faint disabled:hover:bg-transparent"
            data-testid={`reveal-hint-${index + 1}`}
          >
            {revealed ? 'Revealed' : 'Reveal to candidate'}
          </button>
        )}
      </div>
      {open && !locked && <Markdown text={text} className="pb-3 text-sm" />}
    </div>
  );
}

/** The complexity a good solution reaches – hidden until asked for, like a hint. */
function TargetComplexity({ c }: { c: { time: string; space: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 rounded-lg border border-line px-3 py-2 text-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 text-left text-muted hover:text-fg" data-testid="target-complexity">
        <span className="text-warn">⏱</span> Target complexity
        <span className={cx('ml-auto text-xs transition', open && 'rotate-90')}>›</span>
      </button>
      {open && (
        <div className="mt-1.5 text-muted" data-testid="target-complexity-value">
          A good solution runs in <span className="font-mono text-fg">{c.time}</span> time and uses <span className="font-mono text-fg">{c.space}</span> extra
          space.
        </div>
      )}
    </div>
  );
}

export function DescriptionTab({ problem, hints = { kind: 'all' } }: { problem: ProblemDetail; hints?: HintAccess }) {
  const [statement, constraints] = splitConstraints(problem.description);
  return (
    <div className="px-5 py-4" data-testid="description">
      <h1 className="mb-3 text-xl font-semibold tracking-tight" data-testid="problem-title">
        {problem.id}. {problem.title}
      </h1>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <DifficultyBadge difficulty={problem.difficulty} />
        {problem.tags.map((t) => (
          <TagChip key={t}>{TAGS[t as TagId] ?? t}</TagChip>
        ))}
        {problem.status === 'solved' && (
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-ok">
            <IconCheck className="h-3.5 w-3.5" /> Solved
          </span>
        )}
      </div>

      <Markdown text={statement} />

      {problem.examples.map((ex, i) => (
        <div key={i} className="mb-4" data-testid={`example-${i + 1}`}>
          <div className="mb-2 font-semibold">Example {i + 1}:</div>
          <div className="rounded-lg border-l-2 border-line bg-panel-2 px-4 py-3 font-mono text-[13px] leading-relaxed">
            <div>
              <span className="font-semibold text-fg">Input: </span>
              <span className="break-all text-muted">{ex.input.map((f) => `${f.name} = ${f.value}`).join(', ')}</span>
            </div>
            <div>
              <span className="font-semibold text-fg">Output: </span>
              <span className="break-all text-muted">{ex.output}</span>
            </div>
            {ex.explanation && (
              <div className="font-sans text-sm">
                <span className="font-semibold text-fg">Explanation: </span>
                <span className="text-muted">{ex.explanation}</span>
              </div>
            )}
          </div>
        </div>
      ))}

      {constraints && <Markdown text={constraints} className="mt-5" />}

      <div className="mt-6 text-xs text-faint">
        Time limit: {(['python', 'rust', 'c'] as const).map((l) => `${LANG_LABEL[l]} ${problem.limits.timeMs[l]} ms`).join(' · ')} · Memory:{' '}
        {problem.limits.memoryMb} MB
      </div>

      {problem.complexity && hints.kind !== 'hidden' && hints.kind !== 'candidate' && <TargetComplexity c={problem.complexity} />}

      {problem.hints.length > 0 && hints.kind !== 'hidden' && (
        <div className="mt-6 border-b border-line">
          {problem.hints.map((h, i) => (
            <Hint key={i} index={i} text={h} access={hints} />
          ))}
        </div>
      )}
    </div>
  );
}
