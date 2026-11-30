/** Study plans (problem sequences with progress) and topic guides. */

import { useEffect, useState } from 'react';
import { TAGS, type TagId } from '../../../core/tags';
import type { LearnGuide, StudyPlan } from '../../../shared/api';
import { api } from '../api';
import { Markdown } from '../components/Markdown';
import { DifficultyText, IconCheck, IconSpinner, StatusIcon, Tabs, cx } from '../components/ui';
import { href } from '../router';
import { useApp } from '../store';

function useContent() {
  const [plans, setPlans] = useState<StudyPlan[] | null>(null);
  const [guides, setGuides] = useState<LearnGuide[] | null>(null);
  useEffect(() => {
    void api.studyPlans().then(setPlans);
    void api.learnGuides().then(setGuides);
  }, []);
  return { plans, guides };
}

function ProblemLinks({ slugs }: { slugs: string[] }) {
  const problems = useApp((s) => s.problems);
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      {slugs.map((slug) => {
        const p = problems.find((x) => x.slug === slug);
        if (!p) return null;
        return (
          <a
            key={slug}
            href={href({ name: 'problem', slug })}
            className="flex items-center gap-3 border-t border-line px-4 py-2.5 text-sm first:border-t-0 hover:bg-panel-3"
            data-testid={`plan-problem-${slug}`}
          >
            <StatusIcon status={p.status} />
            <span className="flex-1 font-medium">
              {p.id}. {p.title}
            </span>
            <DifficultyText difficulty={p.difficulty} className="text-xs" />
          </a>
        );
      })}
    </div>
  );
}

function planProgress(plan: StudyPlan, solved: Set<string>) {
  const all = plan.sections.flatMap((s) => s.slugs);
  return { done: all.filter((s) => solved.has(s)).length, total: all.length };
}

function useSolved(): Set<string> {
  const problems = useApp((s) => s.problems);
  return new Set(problems.filter((p) => p.status === 'solved').map((p) => p.slug));
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-panel-3">
      <div className="h-full rounded-full bg-accent" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </div>
  );
}

export function LearnPage() {
  const { plans, guides } = useContent();
  const solved = useSolved();
  const [tab, setTab] = useState<'plans' | 'guides'>(() => (sessionStorage.getItem('bb.learnTab') === 'guides' ? 'guides' : 'plans'));
  const choose = (t: 'plans' | 'guides') => {
    sessionStorage.setItem('bb.learnTab', t);
    setTab(t);
  };
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="mb-4 text-2xl font-semibold tracking-tight">Learn</h1>
        <Tabs
          tabs={[
            { id: 'plans', label: 'Study plans', testId: 'learn-tab-plans' },
            { id: 'guides', label: 'Topic guides', testId: 'learn-tab-guides' },
          ]}
          active={tab}
          onChange={choose}
          className="mb-5 px-0"
        />
        {!plans || !guides ? (
          <div className="flex items-center gap-2 text-muted">
            <IconSpinner /> Loading…
          </div>
        ) : tab === 'plans' ? (
          <div className="grid grid-cols-2 gap-4" data-testid="plans">
            {plans.map((p) => {
              const prog = planProgress(p, solved);
              return (
                <a key={p.id} href={href({ name: 'plan', id: p.id })} className="rounded-xl border border-line bg-panel p-5 hover:border-accent/60" data-testid={`plan-${p.id}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-semibold">{p.title}</h2>
                    <span className="text-xs text-muted tabular-nums">
                      {prog.done} / {prog.total}
                    </span>
                  </div>
                  <p className="mt-1 mb-4 text-sm text-muted">{p.description}</p>
                  <ProgressBar {...prog} />
                </a>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4" data-testid="guides">
            {guides.map((g) => {
              const done = g.slugs.filter((s) => solved.has(s)).length;
              return (
                <a key={g.id} href={href({ name: 'guide', id: g.id })} className="rounded-xl border border-line bg-panel p-5 hover:border-accent/60" data-testid={`guide-${g.id}`}>
                  <h2 className="text-base font-semibold">{g.title}</h2>
                  <p className="mt-1 text-sm text-muted">{g.summary}</p>
                  <div className="mt-3 text-xs text-faint">
                    {g.slugs.length} practice problem{g.slugs.length === 1 ? '' : 's'}
                    {g.slugs.length > 0 && ` · ${done} solved`}
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PlanPage({ id }: { id: string }) {
  const { plans } = useContent();
  const solved = useSolved();
  const plan = plans?.find((p) => p.id === id);
  if (!plans) return null;
  if (!plan) return <div className="p-8 text-bad">This study plan does not exist.</div>;
  const prog = planProgress(plan, solved);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8" data-testid="plan-page">
        <a href={href({ name: 'learn' })} className="text-sm text-muted hover:text-fg">
          ← Learn
        </a>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{plan.title}</h1>
        <p className="mt-1 text-muted">{plan.description}</p>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex-1">
            <ProgressBar {...prog} />
          </div>
          <span className="text-sm text-muted tabular-nums" data-testid="plan-progress">
            {prog.done} / {prog.total} solved
          </span>
        </div>
        {plan.sections.map((sec) => {
          const done = sec.slugs.every((s) => solved.has(s));
          return (
            <section key={sec.title} className="mt-7">
              <h2 className={cx('mb-2 flex items-center gap-2 text-base font-semibold', done && 'text-ok')}>
                {done && <IconCheck className="h-4 w-4" />}
                {sec.title}
              </h2>
              <ProblemLinks slugs={sec.slugs} />
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function GuidePage({ id }: { id: string }) {
  const { guides } = useContent();
  const guide = guides?.find((g) => g.id === id);
  if (!guides) return null;
  if (!guide) return <div className="p-8 text-bad">This guide does not exist.</div>;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8" data-testid="guide-page">
        <a href={href({ name: 'learn' })} className="text-sm text-muted hover:text-fg">
          ← Learn
        </a>
        <div className="mt-3 text-xs font-medium tracking-wide text-accent uppercase">{TAGS[guide.topic as TagId] ?? guide.topic}</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{guide.title}</h1>
        <Markdown text={guide.body} className="mt-5" />
        {guide.slugs.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 text-base font-semibold">Practice</h2>
            <ProblemLinks slugs={guide.slugs} />
          </section>
        )}
      </div>
    </div>
  );
}
