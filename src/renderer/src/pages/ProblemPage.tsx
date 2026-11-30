import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Json, parseJson, stringifyJson } from '../../../core/json';
import { LANG_LABEL, LANGS } from '../../../core/lang';
import type { DesignInput, FunctionInput, TestInput } from '../../../core/signature';
import type { Lang, ProblemDetail, SubmissionDetail } from '../../../shared/api';
import { inputFieldNames } from '../../../shared/format';
import { api, errorMessage, isMac } from '../api';
import { BattleBar, formatClock, useHostClock, useNow } from '../collab/BattleBar';
import { activeMockFor, useMock } from '../mock';
import { ListMenu } from './problem/ListMenu';
import { DebugPanel } from './problem/DebugPanel';
import { breakpointLines, useDebug } from '../debug';
import { nextStep, topicOf } from '../roadmap';
import { NotesTab } from './problem/NotesTab';
import { peerNameOf, roleOf, useCollab } from '../collab/store';
import { CodeEditor } from '../components/CodeEditor';
import { SplitPane } from '../components/SplitPane';
import { Button, IconChevronLeft, IconChevronRight, IconList, IconPlay, IconReset, IconSpinner, IconUpload, Select, Tabs, cx } from '../components/ui';
import { getModel } from '../monaco';
import { href, navigate } from '../router';
import { useApp } from '../store';
import { ConsolePanel, type ConsoleTab, type RunState } from './problem/ConsolePanel';
import { LanguageServerBadge } from './problem/LanguageServerBadge';
import { DescriptionTab, type HintAccess } from './problem/DescriptionTab';
import { EditorialTab } from './problem/EditorialTab';
import { SubmissionView } from './problem/SubmissionView';
import { SubmissionsTab } from './problem/SubmissionsTab';
import { CoachCallout, CoachTab } from './problem/CoachTab';
import { type CoachResult, buildCoachReport } from '../../../core/coach/coach';

/** Where this problem sits in the roadmap. */
function TopicChip({ slug }: { slug: string }) {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const topic = topicOf(topics, slug);
  if (!topic) return null;
  const solved = topic.slugs.filter((s) => problems.find((p) => p.slug === s)?.status === 'solved').length;
  return (
    <a
      href={href({ name: 'topic', id: topic.id })}
      className="ml-1 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted hover:border-accent/60 hover:text-fg"
      title="This problem's topic in the roadmap"
      data-testid="topic-chip"
    >
      {topic.title} · {solved}/{topic.slugs.length}
    </a>
  );
}

/** After an accepted submission: the next unsolved problem of the same topic (or the roadmap's next step). */
function NextInTopic({ slug }: { slug: string }) {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const topic = topicOf(topics, slug);
  const unsolved = (s: string) => s !== slug && problems.find((p) => p.slug === s)?.status !== 'solved';
  const sameTopic = topic?.slugs.find(unsolved);
  const step = sameTopic ? { slug: sameTopic, label: `Next in ${topic!.title}` } : (() => {
    const n = nextStep(topics, problems);
    return n && n.slug !== slug ? { slug: n.slug, label: `Next on the roadmap · ${n.topic.title}` } : null;
  })();
  if (!step) return null;
  const p = problems.find((x) => x.slug === step.slug);
  if (!p) return null;
  return (
    <a
      href={href({ name: 'problem', slug: step.slug })}
      className="mb-4 flex items-center justify-between rounded-lg border border-accent/40 bg-accent-soft px-4 py-2.5 text-sm hover:brightness-110"
      data-testid="next-in-topic"
    >
      <span>
        <span className="text-accent">{step.label}:</span> <span className="font-medium">{p.id}. {p.title}</span>
      </span>
      <span className="text-accent">→</span>
    </a>
  );
}

type LeftTab = 'description' | 'coach' | 'editorial' | 'submissions' | 'notes' | 'result';

const mod = isMac ? '⌘' : 'Ctrl';

function exampleCases(p: ProblemDetail): string[][] {
  return p.exampleInputs.map((inp) => {
    if (p.sig.kind === 'design') {
      const d = inp as DesignInput;
      return [stringifyJson(d.ops), stringifyJson(d.args)];
    }
    const f = inp as FunctionInput;
    return p.sig.params.map((prm) => stringifyJson(f[prm.name] ?? null));
  });
}

function coachResultOf(s: SubmissionDetail): CoachResult {
  return { verdict: s.verdict, ...(s.message ? { message: s.message } : s.compileOutput ? { message: s.compileOutput } : {}), ...(s.failedCase ? { failedCase: s.failedCase } : {}) };
}

/** Parses the test case editor; returns the inputs or the first error. */
function parseCases(p: ProblemDetail, cases: string[][]): { inputs: TestInput[] } | { index: number; message: string } {
  const names = inputFieldNames(p.sig);
  const inputs: TestInput[] = [];
  for (let i = 0; i < cases.length; i++) {
    const values: Json[] = [];
    for (let j = 0; j < names.length; j++) {
      try {
        values.push(parseJson(cases[i]![j] ?? ''));
      } catch (e) {
        return { index: i, message: `${names[j]} is not valid JSON (${(e as Error).message})` };
      }
    }
    if (p.sig.kind === 'design') inputs.push({ ops: values[0] as string[], args: values[1] as Json[][] });
    else inputs.push(Object.fromEntries(names.map((n, j) => [n, values[j]!])));
  }
  return { inputs };
}

function usePreferredLang(slug: string): [Lang, (l: Lang) => void] {
  const defaultLang = useApp((s) => s.settings.defaultLang);
  const read = () => {
    const stored = localStorage.getItem(`bb.lang.${slug}`);
    return (LANGS as readonly string[]).includes(stored ?? '') ? (stored as Lang) : defaultLang;
  };
  const [lang, setLang] = useState<Lang>(read);
  useEffect(() => setLang(read()), [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return [
    lang,
    (l: Lang) => {
      localStorage.setItem(`bb.lang.${slug}`, l);
      setLang(l);
    },
  ];
}

export function ProblemPage({ slug }: { slug: string }) {
  const settings = useApp((s) => s.settings);
  const problems = useApp((s) => s.problems);
  const refreshProblems = useApp((s) => s.refreshProblems);

  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [initialCode, setInitialCode] = useState<Record<Lang, string> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lang, setLang] = usePreferredLang(slug);
  const [leftTab, setLeftTab] = useState<LeftTab>('description');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('testcase');
  const [cases, setCases] = useState<string[][]>([]);
  const [runState, setRunState] = useState<RunState>({ status: 'idle' });
  const [activeCase, setActiveCase] = useState(0);
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  /** The latest run or submission, for the coach. */
  const [coachResult, setCoachResult] = useState<CoachResult | undefined>(undefined);
  const [submissionsKey, setSubmissionsKey] = useState(0);
  const runCounter = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ lang: Lang; code: string } | null>(null);

  // debugger ------------------------------------------------------------------------
  const debugStatus = useDebug((s) => s.status);
  const debugTarget = useDebug((s) => s.target);
  const debugFrames = useDebug((s) => s.frames);
  const debugFrameIndex = useDebug((s) => s.frameIndex);
  const debuggers = useDebug((s) => s.debuggers);
  const debugHere = debugTarget !== null && debugTarget.slug === slug && debugStatus !== 'idle';
  const debugLive = debugHere && (debugStatus === 'starting' || debugStatus === 'running' || debugStatus === 'paused');
  const pausedLine = debugHere && debugTarget.lang === lang && debugStatus === 'paused' ? (debugFrames[debugFrameIndex]?.line ?? null) : null;

  // sessions with another person ---------------------------------------------------
  const session = useCollab((s) => s.session);
  const mode = useCollab((s) => s.mode);
  const battle = useCollab((s) => s.battle);
  const interviewer = useCollab((s) => s.interviewer);
  const revealedHints = useCollab((s) => s.hints[slug]);
  const current = useCollab((s) => s.current);
  const docEpoch = useCollab((s) => s.docEpoch);
  const collab = useCollab.getState;
  const role = roleOf(session);
  const peerName = peerNameOf(session);
  /** This problem is the current battle round. */
  const battleHere = battle !== null && battle.slug === slug && (battle.phase === 'playing' || battle.phase === 'countdown');
  const pair = role !== null && mode === 'pair' && battle === null;
  const interview = pair && interviewer !== null;
  const candidate = interview && interviewer !== role;
  const hostClock = useHostClock(battleHere);
  const timeUp = battleHere && hostClock >= battle.startsAt + battle.durationMs;
  // mock interview: this problem is part of the running one
  const mock = useMock((s) => s.current);
  const mockMine = mock !== null && mock.finishedAt === null && mock.slugs.includes(slug) ? mock : null;
  const localNow = useNow(mockMine !== null);
  const mockHere = mockMine !== null && localNow < mockMine.endsAt;
  /** Battle or mock interview: solutions, hints and old submissions are hidden. */
  const timed = battleHere || mockMine !== null;
  const battleLock: string | false = mockMine !== null && !mockHere
    ? "Time's up."
    : !battleHere
      ? false
      : battle.me.solvedAtMs !== undefined
        ? 'Solved – waiting for the other player.'
        : timeUp || battle.phase !== 'playing'
          ? "Time's up."
          : false;
  /** Battle rounds start from the starter code and never touch the drafts; a pair guest edits the host's code. */
  const loadedForBattle = useRef(false);
  const skipDrafts = useRef(false);
  skipDrafts.current = loadedForBattle.current || (pair && role === 'guest');
  const battleTypingRef = useRef(false);
  battleTypingRef.current = battleHere && !battleLock;

  // load problem and drafts --------------------------------------------------
  useEffect(() => {
    let alive = true;
    setProblem(null);
    setInitialCode(null);
    setLoadError(null);
    setLeftTab('description');
    setConsoleTab('testcase');
    setCoachResult(undefined);
    setRunState({ status: 'idle' });
    setSubmission(null);
    const b = useCollab.getState().battle;
    loadedForBattle.current = (b !== null && b.slug === slug && (b.phase === 'playing' || b.phase === 'countdown')) || activeMockFor(slug) !== null;
    (async () => {
      const p = await api.getProblem(slug);
      const drafts = loadedForBattle.current ? LANGS.map(() => null) : await Promise.all(LANGS.map((l) => api.loadDraft(slug, l)));
      if (!alive) return;
      setProblem(p);
      setCases(exampleCases(p));
      setInitialCode(Object.fromEntries(LANGS.map((l, i) => [l, drafts[i] ?? p.starter[l]])) as Record<Lang, string>);
    })().catch((e: unknown) => alive && setLoadError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [slug]);

  // autosave (debounced; flushed when leaving the page) ------------------------
  const flushSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const p = pendingSave.current;
    pendingSave.current = null;
    if (p) void api.saveDraft(slug, p.lang, p.code);
  }, [slug]);

  useEffect(() => flushSave, [flushSave]);

  const onCodeChange = useCallback(
    (code: string) => {
      if (battleTypingRef.current) collab().battleTyping();
      if (skipDrafts.current) return;
      pendingSave.current = { lang, code };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flushSave, 400);
    },
    [lang, flushSave],
  );

  useEffect(() => {
    if (!pair) return;
    const c = collab().current;
    if (c?.slug === slug) {
      if (c.lang !== lang) setLang(c.lang);
    } else collab().openShared(slug, lang);
    // only when the page opens or the session starts; language changes are sent by the selector
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pair, slug]);

  useEffect(() => {
    if (pair && current?.slug === slug && current.lang !== lang) setLang(current.lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pair, current]);

  useEffect(() => {
    if (battleHere) collab().setBattleLang(lang);
  }, [battleHere, lang, collab]);

  const startDebug = useCallback(() => {
    if (!problem || !initialCode || busy || debugLive) return;
    const parsed = parseCases(problem, cases);
    if (!('inputs' in parsed)) {
      setConsoleTab('result');
      setRunState({ status: 'done', id: ++runCounter.current, response: { kind: 'invalid_input', ...parsed } });
      return;
    }
    flushSave();
    const caseIndex = Math.min(activeCase, parsed.inputs.length - 1);
    const model = getModel(slug, lang, initialCode[lang]);
    setConsoleTab('debug');
    void useDebug.getState().start({ slug, lang, code: model.getValue(), input: parsed.inputs[caseIndex]!, breakpoints: breakpointLines(model), caseIndex });
  }, [problem, initialCode, busy, debugLive, cases, flushSave, activeCase, slug, lang]);

  // leaving the problem ends its debug session
  useEffect(
    () => () => {
      const d = useDebug.getState();
      if (d.target?.slug === slug) d.close();
    },
    [slug],
  );

  // debugger shortcuts (F11 / Shift+F11 also come from the main process, before the menu sees them)
  useEffect(() => {
    if (!debugHere) return;
    const onKey = (e: KeyboardEvent) => {
      const d = useDebug.getState();
      const map: Record<string, () => void> = {
        F5: () => (e.shiftKey ? d.stopSession() : d.command('continue')),
        F10: () => d.command('next'),
        F11: () => d.command(e.shiftKey ? 'stepOut' : 'stepIn'),
      };
      const action = map[e.key];
      if (action) {
        e.preventDefault();
        action();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [debugHere]);

  const changeLang = (l: Lang) => {
    flushSave();
    setLang(l);
    if (pair) collab().openShared(slug, l);
  };

  const currentCode = useCallback(() => {
    if (!problem || !initialCode) return '';
    return getModel(slug, lang, initialCode[lang]).getValue();
  }, [problem, initialCode, slug, lang]);

  // run / submit ---------------------------------------------------------------
  const run = useCallback(async () => {
    if (!problem || busy) return;
    flushSave();
    setConsoleTab('result');
    const parsed = parseCases(problem, cases);
    if (!('inputs' in parsed)) {
      setRunState({ status: 'done', id: ++runCounter.current, response: { kind: 'invalid_input', ...parsed } });
      return;
    }
    if (battleLock) return;
    setBusy('run');
    setRunState({ status: 'running' });
    try {
      const response = await api.run({ slug, lang, code: currentCode(), inputs: parsed.inputs });
      setRunState({ status: 'done', id: ++runCounter.current, response });
      if (response.kind === 'result') {
        const failed = response.cases.find((c) => c.status !== 'passed' && c.status !== 'not_run');
        setCoachResult({ verdict: response.verdict, ...(failed?.reason ? { message: failed.reason } : {}), ...(failed ? { failedCase: failed } : {}) });
      }
      if (pair) {
        collab().shareResult(
          response.kind === 'result'
            ? { kind: 'run', slug, lang, verdict: response.verdict, passed: response.cases.filter((c) => c.status === 'passed').length, total: response.cases.length }
            : { kind: 'run', slug, lang, verdict: 'invalid_input' },
        );
      }
    } catch (e) {
      setRunState({ status: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [problem, busy, flushSave, cases, slug, lang, currentCode, battleLock, pair, collab]);

  const submit = useCallback(async () => {
    if (!problem || busy || battleLock) return;
    flushSave();
    setBusy('submit');
    const inBattle = battleHere;
    if (inBattle) collab().battleSubmitStarted();
    try {
      const s = await api.submit({ slug, lang, code: currentCode() });
      if (inBattle) collab().battleSubmitFinished(s);
      if (pair) collab().shareResult({ kind: 'submit', slug, lang, verdict: s.verdict, passed: s.passed, total: s.total, runtimeMs: s.runtimeMs ?? undefined });
      setSubmission(s);
      setCoachResult({ verdict: s.verdict, ...(s.message ? { message: s.message } : s.compileOutput ? { message: s.compileOutput } : {}), ...(s.failedCase ? { failedCase: s.failedCase } : {}) });
      setLeftTab('result');
      setSubmissionsKey((k) => k + 1);
      void refreshProblems();
    } catch (e) {
      if (inBattle) collab().battleSubmitFinished(null);
      setConsoleTab('result');
      setRunState({ status: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [problem, busy, flushSave, slug, lang, currentCode, refreshProblems, battleLock, battleHere, pair, collab]);

  // shortcuts outside the editor (the editor handles them itself)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(isMac ? e.metaKey : e.ctrlKey)) return;
      if ((e.target as HTMLElement | null)?.closest?.('.monaco-editor')) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        void submit();
      } else if (e.key === "'") {
        e.preventDefault();
        void run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run, submit]);

  const resetCode = () => {
    if (!problem || !initialCode) return;
    const model = getModel(slug, lang, initialCode[lang]);
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text: problem.starter[lang] }], () => null);
  };

  const loadCode = (l: Lang, code: string) => {
    if (!problem || !initialCode) return;
    setLang(l);
    const model = getModel(slug, l, initialCode[l]);
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text: code }], () => null);
    void api.saveDraft(slug, l, code);
  };

  /** Copies a failing input into the test case editor, so it can be run and debugged. */
  const useAsTestCase = (values: string[]) => {
    setCases((prev) => {
      const next = prev.length >= 10 ? [...prev.slice(0, 9), values] : [...prev, values];
      setActiveCase(next.length - 1);
      return next;
    });
    setConsoleTab('testcase');
  };

  // neighbours for prev/next ------------------------------------------------------
  const [prev, next] = useMemo(() => {
    const i = problems.findIndex((p) => p.slug === slug);
    return [i > 0 ? problems[i - 1] : undefined, i >= 0 && i < problems.length - 1 ? problems[i + 1] : undefined];
  }, [problems, slug]);

  if (battle !== null && battle.slug === slug && battle.phase === 'countdown') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
        <span className="text-sm">The round starts in</span>
        <span className="font-mono text-5xl text-fg tabular-nums">{formatClock(battle.startsAt - hostClock)}</span>
      </div>
    );
  }
  if (loadError) return <div className="p-8 text-bad">{loadError}</div>;
  if (!problem || !initialCode) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-muted">
        <IconSpinner /> Loading problem…
      </div>
    );
  }

  // battles hide everything that gives the solution away; so does interview mode for the candidate
  const leftTabs: { id: LeftTab; label: string; testId: string }[] = [{ id: 'description', label: 'Description', testId: 'tab-description' }];
  if (!timed && !candidate) leftTabs.push({ id: 'coach', label: 'Coach', testId: 'tab-coach' });
  if (!timed && !candidate) leftTabs.push({ id: 'editorial', label: 'Editorial', testId: 'tab-editorial' });
  if (!timed) leftTabs.push({ id: 'submissions', label: 'Submissions', testId: 'tab-submissions' });
  if (!timed) leftTabs.push({ id: 'notes', label: 'Notes', testId: 'tab-notes' });
  if (submission) leftTabs.push({ id: 'result', label: 'Result', testId: 'tab-submission-result' });
  const activeTab = leftTabs.some((t) => t.id === leftTab) ? leftTab : 'description';
  const hintAccess: HintAccess = timed
    ? { kind: 'hidden' }
    : !interview
      ? { kind: 'all' }
      : candidate
        ? { kind: 'candidate', revealed: revealedHints ?? [] }
        : { kind: 'interviewer', revealed: revealedHints ?? [], onReveal: (i) => collab().releaseHint(slug, i) };

  return (
    <div className="flex h-full flex-col">
      {/* page bar */}
      <div className="flex h-11 flex-none items-center gap-1 px-2">
        {battleHere ? (
          <BattleBar />
        ) : mockMine ? (
          <div className="flex items-center gap-4 px-2 text-sm" data-testid="mock-bar">
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">Mock interview</span>
            <span className={cx('font-mono text-lg tabular-nums', mockMine.endsAt - localNow < 5 * 60_000 ? 'text-bad' : 'text-fg')}>
              {mockHere ? formatClock(mockMine.endsAt - localNow) : "Time's up"}
            </span>
            <a href={href({ name: 'mock' })} className="text-muted hover:text-fg">
              All problems of this interview →
            </a>
          </div>
        ) : (
          <>
        <a href={href({ name: 'list' })} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted hover:bg-panel-3 hover:text-fg">
          <IconList /> Problem list
        </a>
        <button
          type="button"
          disabled={!prev}
          onClick={() => prev && navigate({ name: 'problem', slug: prev.slug })}
          className="rounded-md p-1.5 text-muted hover:bg-panel-3 hover:text-fg disabled:opacity-30"
          title="Previous problem"
          data-testid="prev-problem"
        >
          <IconChevronLeft />
        </button>
        <button
          type="button"
          disabled={!next}
          onClick={() => next && navigate({ name: 'problem', slug: next.slug })}
          className="rounded-md p-1.5 text-muted hover:bg-panel-3 hover:text-fg disabled:opacity-30"
          title="Next problem"
          data-testid="next-problem"
        >
          <IconChevronRight />
        </button>
        <ListMenu slug={slug} />
        <TopicChip slug={slug} />
        {pair && (
          <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-accent" data-testid="pair-badge">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {interview ? (candidate ? `Interview · ${peerName} asks` : `Interview · you ask ${peerName}`) : `Coding together with ${peerName}`}
          </span>
        )}
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {(() => {
            const info = debuggers.find((d) => d.lang === lang);
            const unavailable = info && !info.available;
            return (
              <Button
                onClick={startDebug}
                disabled={busy !== null || !!battleLock || debugLive || unavailable}
                title={unavailable ? `No debugger: ${info.hint ?? ''}` : 'Debug the selected test case – click left of a line number to set a breakpoint'}
                testId="debug-button"
              >
                <span className="text-xs">●</span>
                Debug
              </Button>
            );
          })()}
          <Button onClick={() => void run()} disabled={busy !== null || !!battleLock || debugLive} title={`Run (${mod} + ')`} testId="run-button">
            {busy === 'run' ? <IconSpinner /> : <IconPlay />}
            Run
          </Button>
          <Button onClick={() => void submit()} variant="success" disabled={busy !== null || !!battleLock || debugLive} title={`Submit (${mod} + Enter)`} testId="submit-button">
            {busy === 'submit' ? <IconSpinner /> : <IconUpload />}
            Submit
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 px-1.5 pb-1.5">
        <SplitPane
          direction="horizontal"
          initial={0.45}
          min={0.25}
          storageKey="main"
          first={
            <div className="flex h-full flex-col rounded-lg bg-panel">
              <Tabs tabs={leftTabs} active={activeTab} onChange={setLeftTab} />
              <div className="min-h-0 flex-1 overflow-y-auto">
                {activeTab === 'description' && <DescriptionTab problem={problem} hints={hintAccess} />}
                {activeTab === 'coach' && (
                  <CoachTab problem={problem} lang={lang} getCode={currentCode} result={coachResult} onOpenEditorial={() => setLeftTab('editorial')} />
                )}
                {activeTab === 'editorial' && <EditorialTab problem={problem} lang={lang} />}
                {activeTab === 'submissions' && <SubmissionsTab slug={slug} refreshKey={submissionsKey} onLoadCode={loadCode} />}
                {activeTab === 'notes' && <NotesTab slug={slug} />}
                {activeTab === 'result' && submission && (
                  <div className="px-5 py-4">
                    {submission.verdict === 'accepted' && !timed && <NextInTopic slug={slug} />}
                    {!timed && !candidate && submission.verdict !== 'internal_error' && (
                      <CoachCallout
                        report={buildCoachReport(problem, submission.lang, submission.code, coachResultOf(submission))}
                        onOpen={() => setLeftTab('coach')}
                      />
                    )}
                    {/* no measurements during a battle: they would slow down the judge */}
                    <SubmissionView s={submission} analysis={!timed} onUseCase={timed ? undefined : useAsTestCase} />
                  </div>
                )}
              </div>
            </div>
          }
          second={
            <SplitPane
              direction="vertical"
              initial={0.62}
              min={0.2}
              storageKey="editor"
              first={
                <div className="flex h-full flex-col overflow-hidden rounded-lg bg-panel">
                  <div className="flex h-10 flex-none items-center gap-2 border-b border-line px-3">
                    <Select<Lang>
                      value={lang}
                      onChange={changeLang}
                      options={LANGS.map((l) => ({ value: l, label: LANG_LABEL[l] }))}
                      testId="lang-select"
                      className="py-1"
                    />
                    {settings.languageServers && <LanguageServerBadge lang={lang} />}
                    <button
                      type="button"
                      onClick={resetCode}
                      className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-panel-3 hover:text-fg"
                      title="Reset to the starter code (undo with the editor's undo)"
                      data-testid="reset-code"
                    >
                      <IconReset className="h-3.5 w-3.5" /> Reset code
                    </button>
                  </div>
                  <div className="min-h-0 flex-1">
                    <CodeEditor
                      slug={slug}
                      lang={lang}
                      initial={initialCode[lang]}
                      fontSize={settings.fontSize}
                      theme={settings.theme}
                      vimMode={settings.vimMode}
                      languageServer={settings.languageServers}
                      onChange={onCodeChange}
                      onRun={() => void run()}
                      onSubmit={() => void submit()}
                      readOnly={battleLock || (debugLive ? 'Stop the debugger to edit the code.' : false)}
                      breakpoints
                      pausedLine={pausedLine}
                      shared={pair && role ? { role, peerName, epoch: docEpoch, onDocReady: (key) => collab().docReady(key) } : undefined}
                    />
                  </div>
                </div>
              }
              second={
                <ConsolePanel
                  fieldNames={inputFieldNames(problem.sig)}
                  cases={cases}
                  onCasesChange={setCases}
                  onResetCases={() => setCases(exampleCases(problem))}
                  tab={consoleTab}
                  onTabChange={setConsoleTab}
                  runState={runState}
                  active={activeCase}
                  onActiveChange={setActiveCase}
                  debug={debugHere ? <DebugPanel onRestart={startDebug} /> : undefined}
                />
              }
            />
          }
        />
      </div>
    </div>
  );
}
