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

function Hint({ index, text }: { index: number; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-line">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 py-2.5 text-left text-sm text-muted hover:text-fg"
        data-testid={`hint-${index + 1}`}
      >
        <IconBulb className="text-warn" />
        Hint {index + 1}
        <span className={cx('ml-auto text-xs transition', open && 'rotate-90')}>›</span>
      </button>
      {open && <Markdown text={text} className="pb-3 text-sm" />}
    </div>
  );
}

export function DescriptionTab({ problem }: { problem: ProblemDetail }) {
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

      {problem.hints.length > 0 && (
        <div className="mt-6 border-b border-line">
          {problem.hints.map((h, i) => (
            <Hint key={i} index={i} text={h} />
          ))}
        </div>
      )}
    </div>
  );
}
