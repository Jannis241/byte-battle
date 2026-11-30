/**
 * "Together": host or join a session in the LAN, then code together (with an
 * optional interview mode) or play a battle against each other.
 */

import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import { TAGS } from '../../../core/tags';
import type { BattleRecord, FoundSession, SessionState } from '../../../shared/api';
import { type BattleConfig, type PlayerProgress, type Role, type RoundOutcome, matchScore } from '../../../shared/collab';
import { formatClock, ProgressSummary, useHostClock } from '../collab/BattleBar';
import { ChatPanel } from '../collab/Chat';
import { type BattleState, peerNameOf, roleOf, useCollab } from '../collab/store';
import { Button, DifficultyText, IconSpinner, Select, cx, formatMemory, formatRuntime, timeAgo } from '../components/ui';
import { navigate } from '../router';
import { useApp } from '../store';
import { CodeView } from './problem/CodeView';

const card = 'rounded-xl border border-line bg-panel p-5';
const input = 'rounded-md border border-line bg-panel-2 px-2.5 py-1.5 text-sm outline-none focus:border-accent';

function problemTitle(slug: string | undefined): string {
  if (!slug) return '';
  const p = useApp.getState().problems.find((x) => x.slug === slug);
  return p ? `${p.id}. ${p.title}` : slug;
}

// ---------------------------------------------------------------------------
// not connected
// ---------------------------------------------------------------------------

function NameField() {
  const name = useApp((s) => s.settings.displayName);
  const update = useApp((s) => s.updateSettings);
  const [value, setValue] = useState(name);
  useEffect(() => setValue(name), [name]);
  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="text-muted">Your name</span>
      <input
        value={value}
        maxLength={32}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => value.trim() && value.trim() !== name && void update({ displayName: value.trim() })}
        className={cx(input, 'w-48')}
        data-testid="display-name"
      />
    </label>
  );
}

function ConnectView() {
  const found = useCollab((s) => s.found);
  const discoveryProblem = useCollab((s) => s.discoveryProblem);
  const discover = useCollab((s) => s.discover);
  const host = useCollab((s) => s.host);
  const join = useCollab((s) => s.join);
  const [address, setAddress] = useState('');
  const [port, setPort] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'host' | 'join' | null>(null);

  useEffect(() => {
    discover(true);
    return () => discover(false);
  }, [discover]);

  const pick = (s: FoundSession) => {
    setAddress(s.addresses[0] ?? s.host);
    setPort(String(s.port));
    document.getElementById('join-code')?.focus();
  };

  const doJoin = async () => {
    setBusy('join');
    await join(address.trim(), Number(port), code.trim());
    setBusy(null);
  };

  const doHost = async () => {
    setBusy('host');
    await host();
    setBusy(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Together</h1>
      <p className="mt-1 text-sm text-muted">Code together or battle each other – with someone on your local network. Nothing leaves your network.</p>
      <div className="mt-5">
        <NameField />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-5">
        <div className={card}>
          <h2 className="text-base font-semibold">Host a session</h2>
          <p className="mt-1 text-sm text-muted">The other person finds your session in their list and enters the 6-digit code shown to you.</p>
          <Button variant="primary" className="mt-4" onClick={() => void doHost()} disabled={busy !== null} testId="host-button">
            {busy === 'host' && <IconSpinner />}
            Host session
          </Button>
        </div>

        <div className={card}>
          <h2 className="text-base font-semibold">Join a session</h2>
          <div className="mt-3 space-y-1.5" data-testid="found-sessions">
            {found.length === 0 && discoveryProblem ? (
              <div className="text-sm text-faint" title={discoveryProblem} data-testid="discovery-unavailable">
                Sessions cannot be found automatically on this network. Enter the address and port shown on the host.
              </div>
            ) : found.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-faint">
                <IconSpinner className="h-3.5 w-3.5" /> Looking for sessions on your network…
              </div>
            ) : (
              found.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pick(s)}
                  className="flex w-full items-center justify-between rounded-md border border-line px-3 py-2 text-left text-sm hover:border-accent"
                  data-testid="found-session"
                >
                  <span className="font-medium">{s.name}</span>
                  <span className="font-mono text-xs text-faint">
                    {s.addresses[0] ?? s.host}:{s.port}
                  </span>
                </button>
              ))
            )}
          </div>
          <form
            className="mt-4 grid grid-cols-[1fr_6rem] gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void doJoin();
            }}
          >
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="IP address, e.g. 192.168.1.20" className={input} data-testid="join-address" />
            <input value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ''))} placeholder="Port" className={input} data-testid="join-port" />
            <input
              id="join-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              inputMode="numeric"
              className={cx(input, 'font-mono tracking-widest')}
              data-testid="join-code"
            />
            <Button type="submit" variant="primary" disabled={busy !== null || !address || !port || code.length !== 6} testId="join-button">
              {busy === 'join' && <IconSpinner />}
              Join
            </Button>
          </form>
        </div>
      </div>

      <p className="mt-4 text-xs text-faint">
        Both computers have to be in the same network. When your firewall or macOS asks whether Byte Battle may use the local network or accept
        connections, allow it. If the session does not show up, enter the address and port shown on the host.
      </p>

      <BattleHistory />
    </div>
  );
}

function HostingView({ state }: { state: Extract<SessionState, { status: 'hosting' }> }) {
  const leave = useCollab((s) => s.leave);
  return (
    <div className="mx-auto max-w-xl px-6 py-16 text-center">
      <div className="text-sm text-muted">Your session code</div>
      <div className="mt-2 font-mono text-6xl tracking-[0.2em]" data-testid="session-code">
        {state.code}
      </div>
      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted">
        <IconSpinner /> Waiting for someone to join…
      </div>
      <div className="mt-6 text-xs text-faint">
        Address for joining by hand:{' '}
        {state.addresses.length > 0
          ? state.addresses.map((a) => (
              <span key={a} className="ml-1 font-mono text-muted" data-testid="session-address">
                {a}:{state.port}
              </span>
            ))
          : 'no network found'}
        <span className="hidden" data-testid="session-port">
          {state.port}
        </span>
      </div>
      <Button variant="ghost" className="mt-8" onClick={() => void leave()} testId="leave-button">
        Cancel
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// connected
// ---------------------------------------------------------------------------

function PairPanel() {
  const role = useCollab((s) => roleOf(s.session));
  const peerName = useCollab((s) => peerNameOf(s.session));
  const current = useCollab((s) => s.current);
  const interviewer = useCollab((s) => s.interviewer);
  const setInterviewer = useCollab((s) => s.setInterviewer);
  const value = interviewer === null ? 'off' : interviewer === role ? 'me' : 'peer';
  const other: Role = role === 'host' ? 'guest' : 'host';
  return (
    <div className={card}>
      <h2 className="text-base font-semibold">Pair programming</h2>
      <p className="mt-1 text-sm text-muted">
        Open a problem – {peerName} follows you. You both edit the same code, see each other&apos;s cursor and each other&apos;s results.
      </p>
      <div className="mt-4 flex items-center gap-3">
        {current ? (
          <Button variant="primary" onClick={() => navigate({ name: 'problem', slug: current.slug })} testId="open-shared">
            Open {problemTitle(current.slug)} ({LANG_LABEL[current.lang]})
          </Button>
        ) : null}
        <Button onClick={() => navigate({ name: 'list' })} testId="choose-problem">
          Choose a problem
        </Button>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>
            Interview mode
            <span className="block text-xs text-faint">The candidate cannot see the editorial; the interviewer reveals hints one by one.</span>
          </span>
          <Select<'off' | 'me' | 'peer'>
            value={value}
            onChange={(v) => setInterviewer(v === 'off' ? null : v === 'me' ? role : other)}
            options={[
              { value: 'off', label: 'Off' },
              { value: 'me', label: 'I am the interviewer' },
              { value: 'peer', label: `${peerName} is the interviewer` },
            ]}
            testId="interview-select"
          />
        </label>
      </div>
    </div>
  );
}

function BattleSetup() {
  const config = useCollab((s) => s.battleConfig);
  const setConfig = useCollab((s) => s.setBattleConfig);
  const start = useCollab((s) => s.startBattle);
  const isHost = useCollab((s) => roleOf(s.session) === 'host');
  const peerName = useCollab((s) => peerNameOf(s.session));
  const problems = useApp((s) => s.problems);
  const field = (label: string, control: React.ReactNode) => (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      {control}
    </label>
  );
  const disabled = !isHost;
  return (
    <div className={card}>
      <h2 className="text-base font-semibold">Battle</h2>
      <p className="mt-1 text-sm text-muted">
        Same problem, separate editors, against the clock. Whoever gets an accepted submission first wins the round
        {config.penaltyMinutes > 0 ? `; every wrong submission adds ${config.penaltyMinutes} min` : ''}. When nobody solves it, more passed
        tests win.
      </p>
      <fieldset disabled={disabled} className="mt-4 space-y-3">
        {field(
          'Problem',
          <Select<'random' | 'specific'>
            value={config.pick}
            onChange={(pick) => setConfig({ pick, slug: pick === 'specific' ? (config.slug ?? problems[0]?.slug) : undefined })}
            options={[
              { value: 'random', label: 'Random' },
              { value: 'specific', label: 'Choose one' },
            ]}
            testId="battle-pick"
          />,
        )}
        {config.pick === 'random'
          ? field(
              'Difficulty',
              <Select<BattleConfig['difficulty']>
                value={config.difficulty}
                onChange={(difficulty) => setConfig({ difficulty })}
                options={[
                  { value: 'any', label: 'Any' },
                  { value: 'easy', label: 'Easy' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'hard', label: 'Hard' },
                ]}
                testId="battle-difficulty"
              />,
            )
          : null}
        {config.pick === 'random' &&
          field(
            'Topic',
            <Select<string>
              value={config.topic ?? ''}
              onChange={(topic) => setConfig({ topic: topic || undefined })}
              options={[
                { value: '', label: 'Any' },
                ...Object.entries(TAGS)
                  .filter(([id]) => problems.some((p) => p.tags.includes(id)))
                  .map(([id, label]) => ({ value: id, label })),
              ]}
              testId="battle-topic"
            />,
          )}
        {config.pick === 'specific' &&
          field(
              'Which one',
              <Select<string>
                value={config.slug ?? ''}
                onChange={(slug) => setConfig({ slug })}
                options={problems.map((p) => ({ value: p.slug, label: `${p.id}. ${p.title}` }))}
                testId="battle-problem"
                className="max-w-64"
              />,
          )}
        {field(
          'Time per round',
          <Select<string>
            value={String(config.minutes)}
            onChange={(m) => setConfig({ minutes: Number(m) })}
            options={[5, 10, 15, 20, 30, 45, 60].map((m) => ({ value: String(m), label: `${m} min` }))}
            testId="battle-minutes"
          />,
        )}
        {field(
          'Rounds',
          <Select<string>
            value={String(config.rounds)}
            onChange={(r) => setConfig({ rounds: Number(r) as BattleConfig['rounds'] })}
            options={[
              { value: '1', label: 'One round' },
              { value: '3', label: 'Best of 3' },
              { value: '5', label: 'Best of 5' },
            ]}
            testId="battle-rounds"
          />,
        )}
        {field(
          'Penalty per wrong submission',
          <Select<string>
            value={String(config.penaltyMinutes)}
            onChange={(m) => setConfig({ penaltyMinutes: Number(m) })}
            options={[0, 1, 2, 5].map((m) => ({ value: String(m), label: m === 0 ? 'None' : `${m} min` }))}
            testId="battle-penalty"
          />,
        )}
      </fieldset>
      <div className="mt-5">
        {isHost ? (
          <Button variant="primary" onClick={start} testId="battle-start">
            Start battle
          </Button>
        ) : (
          <span className="text-sm text-muted">{peerName} sets up the battle and starts it.</span>
        )}
      </div>
    </div>
  );
}

function perspective(o: RoundOutcome, role: Role): { me: PlayerProgress; peer: PlayerProgress; result: 'win' | 'loss' | 'draw' } {
  return {
    me: role === 'host' ? o.host : o.guest,
    peer: role === 'host' ? o.guest : o.host,
    result: o.winner === 'draw' ? 'draw' : o.winner === role ? 'win' : 'loss',
  };
}

function PlayerColumn({ name, p, code }: { name: string; p: PlayerProgress; code?: { lang: string; code: string } }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-xs text-faint">
          {p.submissions} submission{p.submissions === 1 ? '' : 's'}
          {p.runtimeMs !== undefined && ` · ${formatRuntime(p.runtimeMs)}`}
          {p.memoryKb !== undefined && ` · ${formatMemory(p.memoryKb)}`}
          {code && ` · ${LANG_LABEL[code.lang as keyof typeof LANG_LABEL] ?? code.lang}`}
        </span>
      </div>
      <ProgressSummary p={p} />
      <div className="mt-2 max-h-80 overflow-auto">
        {code ? (
          <CodeView code={code.code} lang={code.lang as 'python'} />
        ) : (
          <div className="flex items-center gap-2 text-xs text-faint">
            <IconSpinner className="h-3.5 w-3.5" /> Waiting for the code…
          </div>
        )}
      </div>
    </div>
  );
}

function BattleView({ battle }: { battle: BattleState }) {
  const role = useCollab((s) => roleOf(s.session))!;
  const peerName = useCollab((s) => peerNameOf(s.session));
  const nextRound = useCollab((s) => s.nextRound);
  const startBattle = useCollab((s) => s.startBattle);
  const endBattle = useCollab((s) => s.endBattle);
  const now = useHostClock(battle.phase === 'countdown' || battle.phase === 'playing');
  const isHost = role === 'host';
  const score = matchScore(battle.outcomes);
  const mine = isHost ? score.host : score.guest;
  const theirs = isHost ? score.guest : score.host;

  if (battle.phase === 'countdown') {
    return (
      <div className={cx(card, 'py-12 text-center')}>
        <div className="text-sm text-muted">
          Round {battle.round} of {battle.config.rounds} starts in
        </div>
        <div className="mt-2 font-mono text-7xl tabular-nums" data-testid="battle-countdown">
          {Math.max(0, Math.ceil((battle.startsAt - now) / 1000))}
        </div>
        <div className="mt-3 text-sm text-faint">
          {battle.config.minutes} minutes{battle.config.penaltyMinutes > 0 && ` · ${battle.config.penaltyMinutes} min per wrong submission`}
        </div>
      </div>
    );
  }

  if (battle.phase === 'playing') {
    return (
      <div className={cx(card, 'py-10 text-center')}>
        <div className="text-sm text-muted">Round {battle.round} is running</div>
        <div className="mt-2 font-mono text-4xl tabular-nums">{formatClock(battle.startsAt + battle.durationMs - now)}</div>
        <Button variant="primary" className="mt-5" onClick={() => navigate({ name: 'problem', slug: battle.slug })} testId="battle-back">
          Back to the problem
        </Button>
      </div>
    );
  }

  const last = battle.outcomes[battle.outcomes.length - 1]!;
  const view = perspective(last, role);
  const codes = battle.codes[battle.round] ?? {};
  const matchOver = battle.phase === 'match-over';
  const headline = matchOver
    ? mine === theirs
      ? `Draw – ${mine} : ${theirs}`
      : mine > theirs
        ? `You won the battle ${mine} : ${theirs}!`
        : `${peerName} won the battle ${theirs} : ${mine}`
    : view.result === 'draw'
      ? `Round ${battle.round}: draw`
      : view.result === 'win'
        ? `You won round ${battle.round}!`
        : `${peerName} won round ${battle.round}`;

  return (
    <div className={card} data-testid="battle-result">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className={cx('text-xl font-semibold', (matchOver ? mine > theirs : view.result === 'win') ? 'text-ok' : 'text-fg')} data-testid="battle-headline">
            {headline}
          </h2>
          <div className="mt-1 text-sm text-muted">
            {problemTitle(battle.slug)} · {last.reason}
          </div>
        </div>
        {battle.config.rounds > 1 && (
          <div className="text-right text-sm">
            <div className="text-faint">Score</div>
            <div className="font-mono text-lg" data-testid="battle-score">
              {mine} : {theirs}
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-5">
        <PlayerColumn name="You" p={view.me} code={codes.me} />
        <PlayerColumn name={peerName} p={view.peer} code={codes.peer} />
      </div>

      {matchOver && battle.config.rounds > 1 && (
        <table className="mt-5 w-full text-sm">
          <tbody>
            {battle.outcomes.map((o, i) => {
              const v = perspective(o, role);
              return (
                <tr key={i} className="border-t border-line">
                  <td className="py-1.5 text-faint">Round {i + 1}</td>
                  <td>{problemTitle(battle.usedSlugs[i])}</td>
                  <td className={cx('text-right', v.result === 'win' ? 'text-ok' : v.result === 'loss' ? 'text-bad' : 'text-muted')}>
                    {v.result === 'win' ? 'You' : v.result === 'loss' ? peerName : 'Draw'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div className="mt-6 flex items-center gap-2">
        {isHost && !matchOver && (
          <Button variant="primary" onClick={nextRound} testId="battle-next">
            Next round
          </Button>
        )}
        {isHost && matchOver && (
          <Button variant="primary" onClick={startBattle} testId="battle-rematch">
            Rematch
          </Button>
        )}
        {!isHost && <span className="text-sm text-muted">{matchOver ? `${peerName} can start a rematch.` : `${peerName} starts the next round.`}</span>}
        <Button variant="ghost" className="ml-auto" onClick={endBattle} testId="battle-done">
          {matchOver ? 'Done' : 'End battle'}
        </Button>
      </div>
    </div>
  );
}

function BattleHistory() {
  const history = useCollab((s) => s.history);
  const loadHistory = useCollab((s) => s.loadHistory);
  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);
  if (history.length === 0) return null;
  const wins = history.filter((h) => h.result === 'win').length;
  const losses = history.filter((h) => h.result === 'loss').length;
  const draws = history.length - wins - losses;
  return (
    <div className="mt-8" data-testid="battle-history">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Your battles</h2>
        <span className="text-sm text-muted">
          <span className="text-ok">{wins} won</span> · <span className="text-bad">{losses} lost</span> · {draws} draw{draws === 1 ? '' : 's'}
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <table className="w-full text-sm">
          <tbody>
            {history.slice(0, 20).map((h: BattleRecord) => (
              <tr key={h.id} className="border-t border-line first:border-t-0">
                <td className="px-4 py-2">
                  <span className={cx('font-medium', h.result === 'win' ? 'text-ok' : h.result === 'loss' ? 'text-bad' : 'text-muted')}>
                    {h.result === 'win' ? 'Won' : h.result === 'loss' ? 'Lost' : 'Draw'}
                  </span>{' '}
                  against {h.opponent}
                </td>
                <td className="font-mono">
                  {h.myWins} : {h.theirWins}
                </td>
                <td className="text-muted">
                  {h.config.pick === 'random' ? (
                    h.config.difficulty === 'any' ? (
                      'Random'
                    ) : (
                      <DifficultyText difficulty={h.config.difficulty} />
                    )
                  ) : (
                    problemTitle(h.config.slug)
                  )}
                  {' · '}
                  {h.config.minutes} min
                </td>
                <td className="px-4 text-right text-faint">{timeAgo(h.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Lobby({ state }: { state: Extract<SessionState, { status: 'connected' }> }) {
  const mode = useCollab((s) => s.mode);
  const setMode = useCollab((s) => s.setMode);
  const battle = useCollab((s) => s.battle);
  const leave = useCollab((s) => s.leave);
  const busy = battle !== null && (battle.phase === 'countdown' || battle.phase === 'playing');
  return (
    <div className="mx-auto flex h-full max-w-6xl gap-5 px-6 py-6">
      <div className="min-w-0 flex-1 overflow-y-auto pr-1">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-ok" />
          <h1 className="text-xl font-semibold" data-testid="connected-with">
            Connected with {state.peerName}
          </h1>
          {state.role === 'host' && state.code && <span className="font-mono text-xs text-faint">code {state.code}</span>}
          <Button variant="ghost" className="ml-auto" onClick={() => void leave()} testId="leave-button">
            Leave session
          </Button>
        </div>

        <div className="mt-5 flex gap-2">
          {(['pair', 'battle'] as const).map((m) => (
            <button
              key={m}
              type="button"
              disabled={busy}
              onClick={() => setMode(m)}
              className={cx(
                'flex-1 rounded-xl border px-4 py-3 text-left transition disabled:opacity-50',
                mode === m ? 'border-accent bg-accent-soft' : 'border-line bg-panel hover:border-accent/60',
              )}
              data-testid={`mode-${m}`}
            >
              <div className="text-sm font-semibold">{m === 'pair' ? 'Code together' : 'Battle'}</div>
              <div className="text-xs text-muted">{m === 'pair' ? 'One shared editor, chat and interview mode' : 'Race each other on the same problem'}</div>
            </button>
          ))}
        </div>

        <div className="mt-5">
          {mode === 'pair' && <PairPanel />}
          {mode === 'battle' && (battle ? <BattleView battle={battle} /> : <BattleSetup />)}
          {mode === null && <div className="text-sm text-muted">Choose what you want to do – the other person sees your choice.</div>}
        </div>
        {mode === 'battle' && <BattleHistory />}
      </div>
      <div className="flex w-80 flex-none flex-col overflow-hidden rounded-xl border border-line bg-panel">
        <div className="border-b border-line px-3 py-2 text-sm font-medium">Chat</div>
        <ChatPanel className="flex-1" />
      </div>
    </div>
  );
}

export function SessionPage() {
  const session = useCollab((s) => s.session);
  const setChatOpen = useCollab((s) => s.setChatOpen);
  useEffect(() => {
    setChatOpen(true);
    return () => setChatOpen(false);
  }, [setChatOpen]);
  if (session.status === 'idle') return <ConnectView />;
  if (session.status === 'hosting') return <HostingView state={session} />;
  return <Lobby state={session} />;
}
