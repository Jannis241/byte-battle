/**
 * State of the LAN session in the renderer: connection, chat, pair programming,
 * interview mode and battles. The host is the referee of battles and owns the
 * shared document; the guest follows.
 */

import { create } from 'zustand';
import { LANGS } from '../../../core/lang';
import { TAGS } from '../../../core/tags';
import { VERDICT_LABEL } from '../../../core/verdict';
import type { BattleRecord, FoundSession, Lang, SessionEvent, SessionState, SubmissionDetail } from '../../../shared/api';
import {
  type BattleConfig,
  type CollabMessage,
  type CollabMode,
  DEFAULT_BATTLE,
  EMPTY_PROGRESS,
  type PlayerProgress,
  type Role,
  type RoundOutcome,
  decideRound,
  isCollabMessage,
  matchScore,
  matchWinner,
} from '../../../shared/collab';
import { api, errorMessage } from '../api';
import { disposeModels, peekModel } from '../monaco';
import { currentRoute, navigate } from '../router';
import { useApp } from '../store';
import * as shared from './yjs';

/** Countdown before a round starts. */
export const COUNTDOWN_MS = 5_000;
/** After the time is up, submissions started just before still count. */
const GRACE_MS = 1_500;

export interface ChatEntry {
  id: number;
  from: 'me' | 'peer' | 'system';
  text: string;
  at: number;
}

export type BattlePhase = 'countdown' | 'playing' | 'round-over' | 'match-over';

export interface BattleState {
  config: BattleConfig;
  phase: BattlePhase;
  round: number;
  slug: string;
  /** Host clock. */
  startsAt: number;
  durationMs: number;
  me: PlayerProgress;
  peer: PlayerProgress;
  myLang: Lang;
  outcomes: RoundOutcome[];
  /** Both solutions of each finished round. */
  codes: Record<number, { me?: { lang: Lang; code: string }; peer?: { lang: Lang; code: string } }>;
  usedSlugs: string[];
  /** The match result, once saved to the history. */
  record?: BattleRecord;
  /** When the other player last typed (local clock). */
  peerTypingAt?: number;
}

interface CollabState {
  session: SessionState;
  found: FoundSession[];
  discovering: boolean;
  discoveryProblem: string | null;
  error: string | null;
  mode: CollabMode | null;
  chat: ChatEntry[];
  unread: number;
  chatOpen: boolean;
  /** Interview mode (pair programming): who asks. */
  interviewer: Role | null;
  /** Hints the interviewer released, per problem. */
  hints: Record<string, number[]>;
  /** The problem both work on (pair programming). */
  current: { slug: string; lang: Lang } | null;
  /** host clock − local clock */
  clockOffset: number;
  /** Increases whenever the shared document is replaced; editors bind again. */
  docEpoch: number;
  battleConfig: BattleConfig;
  battle: BattleState | null;
  history: BattleRecord[];
  toast: { id: number; text: string } | null;

  init(): void;
  host(): Promise<void>;
  join(address: string, port: number, code: string): Promise<void>;
  leave(): Promise<void>;
  discover(on: boolean): void;
  dismissError(): void;
  sendChat(text: string): void;
  setChatOpen(open: boolean): void;
  setMode(mode: CollabMode | null): void;
  openShared(slug: string, lang: Lang): void;
  shareResult(r: Omit<Extract<CollabMessage, { t: 'result' }>, 't'>): void;
  /** Host: the shared text `key` now holds the host's code. */
  docReady(key: string): void;
  setInterviewer(role: Role | null): void;
  releaseHint(slug: string, index: number): void;
  setBattleConfig(patch: Partial<BattleConfig>): void;
  startBattle(): void;
  nextRound(): void;
  endBattle(): void;
  setBattleLang(lang: Lang): void;
  battleSubmitStarted(): void;
  /** Tells the other player that this one is typing (throttled). */
  battleTyping(): void;
  battleSubmitFinished(s: SubmissionDetail | null): void;
  loadHistory(): Promise<void>;
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

export function roleOf(session: SessionState): Role | null {
  return session.status === 'connected' ? session.role : null;
}

export function peerNameOf(session: SessionState): string {
  return session.status === 'connected' ? session.peerName : '';
}

/** The host's clock, which times all battles. */
export function hostNow(): number {
  return Date.now() + useCollab.getState().clockOffset;
}

const isLang = (x: unknown): x is Lang => (LANGS as readonly unknown[]).includes(x);
const isRole = (x: unknown): x is Role => x === 'host' || x === 'guest';
const knownSlug = (slug: unknown): slug is string => typeof slug === 'string' && useApp.getState().problems.some((p) => p.slug === slug);

function send(msg: CollabMessage): void {
  void api.sessionSend(msg).catch(() => {});
}

let chatId = 0;
let toastId = 0;
let ticker: ReturnType<typeof setInterval> | null = null;
let bestRtt = Infinity;
let lastTypingSent = 0;

function sanitizeProgress(x: unknown): PlayerProgress {
  const p = (x ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
  return {
    submissions: num(p.submissions) ?? 0,
    wrong: num(p.wrong) ?? 0,
    bestPassed: num(p.bestPassed) ?? 0,
    total: num(p.total) ?? 0,
    bestAtMs: num(p.bestAtMs),
    solvedAtMs: num(p.solvedAtMs),
    pendingAtMs: num(p.pendingAtMs),
    runtimeMs: num(p.runtimeMs),
    memoryKb: num(p.memoryKb),
    lang: isLang(p.lang) ? p.lang : undefined,
  };
}

function sanitizeConfig(x: unknown): BattleConfig {
  const c = (x ?? {}) as Record<string, unknown>;
  const minutes = typeof c.minutes === 'number' && c.minutes >= 1 && c.minutes <= 180 ? Math.round(c.minutes) : DEFAULT_BATTLE.minutes;
  const rounds = c.rounds === 3 || c.rounds === 5 ? c.rounds : 1;
  const penalty = typeof c.penaltyMinutes === 'number' && c.penaltyMinutes >= 0 && c.penaltyMinutes <= 30 ? c.penaltyMinutes : 0;
  const difficulty = c.difficulty === 'easy' || c.difficulty === 'medium' || c.difficulty === 'hard' ? c.difficulty : 'any';
  const pick = c.pick === 'specific' && knownSlug(c.slug) ? 'specific' : 'random';
  const topic = pick === 'random' && typeof c.topic === 'string' && c.topic in TAGS ? c.topic : undefined;
  return {
    pick,
    slug: pick === 'specific' ? (c.slug as string) : undefined,
    difficulty,
    topic,
    minutes,
    rounds: pick === 'specific' ? 1 : rounds,
    penaltyMinutes: penalty,
  };
}

// ---------------------------------------------------------------------------
// store
// ---------------------------------------------------------------------------

export const useCollab = create<CollabState>((set, get) => {
  const system = (text: string) => set((s) => ({ chat: [...s.chat, { id: ++chatId, from: 'system', text, at: Date.now() }] }));
  const toast = (text: string) => set({ toast: { id: ++toastId, text } });

  /** Fresh shared document; the host sends everything the guest needs. */
  const startPartnership = (role: Role) => {
    shared.resetDoc(send);
    stopTicker();
    const s = get();
    if (s.battle) disposeModels(s.battle.slug);
    set({ docEpoch: s.docEpoch + 1, battle: null, hints: {}, interviewer: role === 'host' ? s.interviewer : null, clockOffset: 0 });
    if (role === 'host') {
      const st = get();
      send({ t: 'mode', mode: st.mode });
      send({ t: 'battle-config', config: st.battleConfig });
      send({ t: 'interview', interviewer: st.interviewer });
      if (st.mode === 'pair' && st.current) send({ t: 'open', ...st.current });
    } else {
      set({ mode: null, current: null });
      syncClock();
    }
  };

  const syncClock = () => {
    bestRtt = Infinity;
    for (let i = 0; i < 5; i++) setTimeout(() => send({ t: 'ping', at: Date.now() }), i * 150);
  };

  const handleState = (state: SessionState) => {
    const prev = get().session;
    const was = prev.status === 'connected';
    set({ session: state });
    if (state.status === 'connected' && !was) {
      set({ chat: [], unread: 0 });
      system(`Connected with ${state.peerName}.`);
      startPartnership(state.role);
    } else if (state.status !== 'connected' && was) {
      const b = get().battle;
      const running = b && (b.phase === 'countdown' || b.phase === 'playing');
      shared.resetDoc(null);
      stopTicker();
      if (b) disposeModels(b.slug);
      set((s) => ({
        docEpoch: s.docEpoch + 1,
        battle: null,
        interviewer: null,
        current: state.status === 'hosting' ? s.current : null,
        mode: state.status === 'hosting' ? s.mode : null,
      }));
      system(`${prev.peerName} left the session.`);
      if (running) {
        set({ error: 'The connection was lost – the battle was cancelled.' });
        navigate({ name: 'session' });
      }
    }
  };

  const handleMessage = (m: CollabMessage) => {
    const st = get();
    const role = roleOf(st.session);
    if (!role) return;
    switch (m.t) {
      case 'sync-request':
        if (role === 'host') startPartnership('host');
        else {
          startPartnership('guest');
          send({ t: 'sync-request' });
        }
        return;
      case 'mode':
        if (m.mode !== null && m.mode !== 'pair' && m.mode !== 'battle') return;
        if (m.mode !== 'battle' && st.battle) endBattleLocally();
        set({ mode: m.mode });
        return;
      case 'open': {
        if (st.mode !== 'pair' || !knownSlug(m.slug) || !isLang(m.lang)) return;
        set({ current: { slug: m.slug, lang: m.lang } });
        const r = currentRoute();
        if (r.name !== 'problem' || r.slug !== m.slug) navigate({ name: 'problem', slug: m.slug });
        return;
      }
      case 'yjs':
        if (typeof m.u === 'string') shared.applyRemoteUpdate(m.u);
        return;
      case 'doc-ready':
        if (typeof m.key === 'string') shared.markDocReady(m.key);
        return;
      case 'cursor':
        if (typeof m.key === 'string' && typeof m.anchor === 'string' && typeof m.head === 'string') shared.applyRemoteCursor(m.key, m.anchor, m.head);
        return;
      case 'chat': {
        if (typeof m.text !== 'string') return;
        const text = m.text.slice(0, 2000);
        set((s) => ({ chat: [...s.chat, { id: ++chatId, from: 'peer', text, at: Date.now() }], unread: s.chatOpen ? 0 : s.unread + 1 }));
        if (!st.chatOpen) toast(`${peerNameOf(st.session)}: ${text.slice(0, 80)}`);
        return;
      }
      case 'result': {
        const problem = useApp.getState().problems.find((p) => p.slug === m.slug);
        const title = problem ? `${problem.id}. ${problem.title}` : m.slug;
        const verdict = m.verdict === 'invalid_input' ? 'Invalid test input' : (VERDICT_LABEL[m.verdict] ?? String(m.verdict));
        const tests = typeof m.passed === 'number' && typeof m.total === 'number' ? ` (${m.passed}/${m.total} tests)` : '';
        const text = `${peerNameOf(st.session)} ${m.kind === 'submit' ? 'submitted' : 'ran'} ${title}: ${verdict}${tests}`;
        system(text);
        toast(text);
        return;
      }
      case 'interview':
        if (m.interviewer === null || isRole(m.interviewer)) set({ interviewer: m.interviewer });
        return;
      case 'hint':
        if (typeof m.slug === 'string' && Number.isInteger(m.index)) {
          set((s) => ({ hints: { ...s.hints, [m.slug]: [...new Set([...(s.hints[m.slug] ?? []), m.index])] } }));
          toast(`Hint ${m.index + 1} was revealed.`);
        }
        return;
      case 'ping':
        if (role === 'host') send({ t: 'pong', at: m.at, hostTime: Date.now() });
        return;
      case 'pong': {
        if (role !== 'guest' || typeof m.at !== 'number' || typeof m.hostTime !== 'number') return;
        const now = Date.now();
        const rtt = now - m.at;
        if (rtt >= 0 && rtt < bestRtt) {
          bestRtt = rtt;
          set({ clockOffset: m.hostTime + rtt / 2 - now });
        }
        return;
      }
      case 'battle-config':
        if (role === 'guest') set({ battleConfig: sanitizeConfig(m.config) });
        return;
      case 'battle-round':
        if (role !== 'guest' || !knownSlug(m.slug) || !Number.isInteger(m.round)) return;
        if (typeof m.startsAt !== 'number' || typeof m.durationMs !== 'number') return;
        applyRound(m.round, m.slug, m.startsAt, m.durationMs);
        return;
      case 'battle-progress':
        if (st.battle && m.round === st.battle.round && (st.battle.phase === 'playing' || st.battle.phase === 'countdown')) {
          set({ battle: { ...st.battle, peer: sanitizeProgress(m.progress) } });
          if (role === 'host') referee();
        }
        return;
      case 'battle-round-end':
        if (role === 'guest' && st.battle && m.round === st.battle.round && m.outcome) {
          const o = m.outcome;
          if (o.winner !== 'draw' && !isRole(o.winner)) return;
          finishRound({ winner: o.winner, reason: String(o.reason ?? ''), host: sanitizeProgress(o.host), guest: sanitizeProgress(o.guest) });
        }
        return;
      case 'battle-code':
        if (st.battle && isLang(m.lang) && typeof m.code === 'string') {
          const codes = { ...st.battle.codes, [m.round]: { ...st.battle.codes[m.round], peer: { lang: m.lang, code: m.code.slice(0, 200_000) } } };
          set({ battle: { ...st.battle, codes } });
        }
        return;
      case 'battle-typing':
        if (st.battle && m.round === st.battle.round && st.battle.phase === 'playing') set({ battle: { ...st.battle, peerTypingAt: Date.now() } });
        return;
      case 'battle-end':
        if (st.battle && st.battle.phase !== 'match-over') {
          const running = st.battle.phase === 'countdown' || st.battle.phase === 'playing';
          endBattleLocally();
          if (running) {
            system(`${peerNameOf(st.session)} ended the battle.`);
            navigate({ name: 'session' });
          }
        }
        return;
    }
  };

  // battles -------------------------------------------------------------------

  const stopTicker = () => {
    if (ticker) clearInterval(ticker);
    ticker = null;
  };

  const startTicker = () => {
    if (ticker) return;
    ticker = setInterval(() => {
      const b = get().battle;
      if (!b || (b.phase !== 'countdown' && b.phase !== 'playing')) return stopTicker();
      if (b.phase === 'countdown' && hostNow() >= b.startsAt) {
        set({ battle: { ...b, phase: 'playing' } });
        navigate({ name: 'problem', slug: b.slug });
      } else if (b.phase === 'playing' && roleOf(get().session) === 'host') {
        referee();
      }
    }, 200);
  };

  const pickSlug = (config: BattleConfig, used: string[]): string | null => {
    if (config.pick === 'specific' && config.slug) return config.slug;
    const problems = useApp.getState().problems;
    const all = problems.filter(
      (p) => (config.difficulty === 'any' || p.difficulty === config.difficulty) && (!config.topic || p.tags.includes(config.topic)),
    );
    const fresh = all.filter((p) => !used.includes(p.slug));
    const pool = fresh.length > 0 ? fresh : all;
    return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)]!.slug : null;
  };

  const applyRound = (round: number, slug: string, startsAt: number, durationMs: number) => {
    const prev = get().battle;
    const first = round === 1 || !prev;
    if (prev) disposeModels(prev.slug);
    disposeModels(slug); // fresh editors with the starter code; drafts stay untouched
    set({
      battle: {
        config: get().battleConfig,
        phase: 'countdown',
        round,
        slug,
        startsAt,
        durationMs,
        me: { ...EMPTY_PROGRESS },
        peer: { ...EMPTY_PROGRESS },
        myLang: prev?.myLang ?? useApp.getState().settings.defaultLang,
        outcomes: first ? [] : prev.outcomes,
        codes: first ? {} : prev.codes,
        usedSlugs: first ? [slug] : [...prev.usedSlugs, slug],
      },
    });
    navigate({ name: 'session' });
    startTicker();
  };

  const beginRound = (round: number, used: string[]) => {
    const config = get().battleConfig;
    const slug = pickSlug(config, used);
    if (!slug) return set({ error: 'No problem matches this difficulty and topic.' });
    const startsAt = Date.now() + COUNTDOWN_MS;
    const durationMs = config.minutes * 60_000;
    send({ t: 'battle-round', round, slug, startsAt, durationMs });
    applyRound(round, slug, startsAt, durationMs);
  };

  /** Host only: decides the round as soon as the result is certain. */
  const referee = () => {
    const b = get().battle;
    if (!b || b.phase !== 'playing') return;
    const elapsed = Date.now() - b.startsAt;
    const outcome = decideRound(b.me, b.peer, elapsed, b.durationMs + GRACE_MS, b.config.penaltyMinutes * 60_000);
    if (!outcome) return;
    send({ t: 'battle-round-end', round: b.round, outcome });
    finishRound(outcome);
  };

  const finishRound = (outcome: RoundOutcome) => {
    const b = get().battle;
    if (!b || (b.phase !== 'playing' && b.phase !== 'countdown')) return;
    const code = peekModel(b.slug, b.myLang) ?? '';
    send({ t: 'battle-code', round: b.round, lang: b.myLang, code });
    const outcomes = [...b.outcomes, outcome];
    const winner = matchWinner(outcomes, b.config.rounds);
    const codes = { ...b.codes, [b.round]: { ...b.codes[b.round], me: { lang: b.myLang, code } } };
    set({ battle: { ...b, phase: winner ? 'match-over' : 'round-over', outcomes, codes } });
    stopTicker();
    navigate({ name: 'session' });
    // after the problem page has closed
    setTimeout(() => disposeModels(b.slug), 100);
    if (winner) void saveRecord(winner);
  };

  const saveRecord = async (winner: Role | 'draw') => {
    const st = get();
    const role = roleOf(st.session);
    const b = st.battle;
    if (!role || !b) return;
    const score = matchScore(b.outcomes);
    const mine = role === 'host' ? score.host : score.guest;
    const theirs = role === 'host' ? score.guest : score.host;
    try {
      const record = await api.saveBattle({
        opponent: peerNameOf(st.session),
        role,
        config: b.config,
        rounds: b.outcomes,
        result: winner === 'draw' ? 'draw' : winner === role ? 'win' : 'loss',
        myWins: mine,
        theirWins: theirs,
      });
      set((s) => ({ history: [record, ...s.history], battle: s.battle ? { ...s.battle, record } : s.battle }));
    } catch (e) {
      set({ error: `The battle could not be saved: ${errorMessage(e)}` });
    }
  };

  const endBattleLocally = () => {
    const b = get().battle;
    stopTicker();
    if (b) disposeModels(b.slug);
    set({ battle: null });
  };

  const updateMe = (fn: (p: PlayerProgress, b: BattleState) => PlayerProgress) => {
    const b = get().battle;
    if (!b || b.phase !== 'playing') return;
    const me = fn(b.me, b);
    set({ battle: { ...b, me } });
    send({ t: 'battle-progress', round: b.round, progress: me });
    if (roleOf(get().session) === 'host') referee();
  };

  return {
    session: { status: 'idle' },
    found: [],
    discovering: false,
    discoveryProblem: null,
    error: null,
    mode: null,
    chat: [],
    unread: 0,
    chatOpen: false,
    interviewer: null,
    hints: {},
    current: null,
    clockOffset: 0,
    docEpoch: 0,
    battleConfig: DEFAULT_BATTLE,
    battle: null,
    history: [],
    toast: null,

    init() {
      window.bbEvents.onSessionEvent((e: SessionEvent) => {
        if (e.type === 'state') handleState(e.state);
        else if (e.type === 'found') set({ found: e.sessions });
        else if (e.type === 'discovery-unavailable') set({ discoveryProblem: e.message });
        else if (e.type === 'error') set({ error: e.message });
        else if (e.type === 'message' && isCollabMessage(e.data)) {
          try {
            handleMessage(e.data);
          } catch (err) {
            // a malformed message (e.g. a broken document update) must not take the window down
            console.error('session message failed', e.data.t, err);
          }
        }
      });
      void api.sessionState().then((state) => {
        if (state.status === 'connected') {
          // the window was reloaded during a session: ask the other side for its state
          set({ session: state });
          system(`Connected with ${state.peerName}.`);
          shared.resetDoc(send);
          set((s) => ({ docEpoch: s.docEpoch + 1 }));
          if (state.role === 'guest') syncClock();
          send({ t: 'sync-request' });
        } else {
          set({ session: state });
        }
      });
    },

    async host() {
      set({ error: null });
      try {
        await api.sessionHost();
      } catch (e) {
        set({ error: errorMessage(e) });
      }
    },

    async join(address, port, code) {
      set({ error: null });
      try {
        await api.sessionJoin({ address, port, code });
      } catch (e) {
        set({ error: errorMessage(e) });
      }
    },

    async leave() {
      const b = get().battle;
      if (b && (b.phase === 'playing' || b.phase === 'countdown')) send({ t: 'battle-end' });
      await api.sessionLeave();
      set({ mode: null, current: null, interviewer: null });
    },

    discover(on) {
      set({ discovering: on, found: on ? get().found : [] });
      void api.sessionDiscover(on);
    },

    dismissError() {
      set({ error: null });
    },

    sendChat(text) {
      const t = text.trim().slice(0, 2000);
      if (!t || !roleOf(get().session)) return;
      send({ t: 'chat', text: t, at: Date.now() });
      set((s) => ({ chat: [...s.chat, { id: ++chatId, from: 'me', text: t, at: Date.now() }] }));
    },

    setChatOpen(open) {
      set({ chatOpen: open, unread: open ? 0 : get().unread });
    },

    setMode(mode) {
      const st = get();
      if (st.battle && mode !== 'battle') {
        send({ t: 'battle-end' });
        endBattleLocally();
      }
      set({ mode, interviewer: mode === 'pair' ? st.interviewer : null });
      send({ t: 'mode', mode });
    },

    openShared(slug, lang) {
      const st = get();
      if (st.mode !== 'pair' || !roleOf(st.session)) return;
      if (st.current?.slug === slug && st.current.lang === lang) return;
      set({ current: { slug, lang } });
      send({ t: 'open', slug, lang });
    },

    shareResult(r) {
      const st = get();
      if (st.mode !== 'pair' || !roleOf(st.session)) return;
      send({ t: 'result', ...r });
    },

    docReady(key) {
      if (roleOf(get().session) === 'host') send({ t: 'doc-ready', key });
    },

    setInterviewer(role) {
      set({ interviewer: role });
      send({ t: 'interview', interviewer: role });
    },

    releaseHint(slug, index) {
      set((s) => ({ hints: { ...s.hints, [slug]: [...new Set([...(s.hints[slug] ?? []), index])] } }));
      send({ t: 'hint', slug, index });
    },

    setBattleConfig(patch) {
      const config = sanitizeConfig({ ...get().battleConfig, ...patch });
      set({ battleConfig: config });
      if (roleOf(get().session) === 'host') send({ t: 'battle-config', config });
    },

    startBattle() {
      if (roleOf(get().session) !== 'host') return;
      set({ error: null });
      beginRound(1, []);
    },

    nextRound() {
      const b = get().battle;
      if (roleOf(get().session) !== 'host' || !b || b.phase !== 'round-over') return;
      beginRound(b.round + 1, b.usedSlugs);
    },

    endBattle() {
      // after the last round each side closes the results on its own; earlier it ends the match for both
      if (get().battle?.phase !== 'match-over') send({ t: 'battle-end' });
      endBattleLocally();
    },

    setBattleLang(lang) {
      const b = get().battle;
      if (b && b.myLang !== lang) set({ battle: { ...b, myLang: lang } });
    },

    battleTyping() {
      const b = get().battle;
      if (!b || b.phase !== 'playing' || Date.now() - lastTypingSent < 2_000) return;
      lastTypingSent = Date.now();
      send({ t: 'battle-typing', round: b.round });
    },

    battleSubmitStarted() {
      updateMe((p, b) => ({ ...p, pendingAtMs: Math.max(0, hostNow() - b.startsAt) }));
    },

    battleSubmitFinished(s) {
      updateMe((p) => {
        const startedAt = p.pendingAtMs ?? 0;
        const next: PlayerProgress = { ...p, pendingAtMs: undefined };
        if (!s || p.solvedAtMs !== undefined) return next;
        next.submissions += 1;
        next.total = s.total;
        next.lang = s.lang;
        if (s.passed > p.bestPassed) {
          next.bestPassed = s.passed;
          next.bestAtMs = startedAt;
        }
        if (s.verdict === 'accepted') {
          next.solvedAtMs = startedAt;
          next.runtimeMs = s.runtimeMs ?? undefined;
          next.memoryKb = s.memoryKb ?? undefined;
        } else if (s.verdict !== 'compile_error' && s.verdict !== 'internal_error') {
          next.wrong += 1;
        }
        return next;
      });
    },

    async loadHistory() {
      set({ history: await api.listBattles() });
    },
  };
});
