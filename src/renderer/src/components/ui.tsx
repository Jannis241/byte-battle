import type { ReactNode } from 'react';
import { VERDICT_LABEL, type Verdict } from '../../../core/verdict';
import type { Difficulty, ProblemStatus } from '../../../shared/api';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Icons (inline SVG, 16px grid)
// ---------------------------------------------------------------------------

type IconProps = { className?: string };

const svg = (path: ReactNode, viewBox = '0 0 16 16') =>
  function Icon({ className }: IconProps) {
    return (
      <svg viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={cx('h-4 w-4', className)} aria-hidden>
        {path}
      </svg>
    );
  };

export const IconPlay = svg(<path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor" stroke="none" />);
export const IconUpload = svg(<path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10" />);
export const IconCheck = svg(<path d="m3.5 8.5 3 3 6-7" />);
export const IconCircle = svg(<circle cx="8" cy="8" r="5" />);
export const IconX = svg(<path d="m4.5 4.5 7 7m0-7-7 7" />);
export const IconReset = svg(<path d="M3 8a5 5 0 1 0 1.6-3.7M3 3v2.8h2.8" />);
export const IconShuffle = svg(<path d="M2.5 4.5h2.3c1.4 0 2.2.7 3 2l1.4 2.8c.7 1.3 1.6 2.2 3 2.2h1.3M11.8 9.8l1.7 1.7-1.7 1.7M2.5 11.5h2.3c.9 0 1.5-.3 2-.9M9.4 5.4c.5-.6 1.1-.9 2-.9h2.1M11.8 2.8l1.7 1.7-1.7 1.7" />);
export const IconSearch = svg(<path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zm7 2-3.4-3.4" />);
export const IconSun = svg(<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0-9.5v1.3m0 10.4v1.3M1.5 8h1.3m10.4 0h1.3M3.4 3.4l.9.9m7.4 7.4.9.9m0-9.2-.9.9m-7.4 7.4-.9.9" />);
export const IconMoon = svg(<path d="M13.5 9.8A5.8 5.8 0 0 1 6.2 2.5a5.8 5.8 0 1 0 7.3 7.3z" />);
export const IconChevronLeft = svg(<path d="M10 3.5 5.5 8l4.5 4.5" />);
export const IconChevronRight = svg(<path d="M6 3.5 10.5 8 6 12.5" />);
export const IconList = svg(<path d="M5.5 4h8m-8 4h8m-8 4h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" />);
export const IconPlus = svg(<path d="M8 3.5v9M3.5 8h9" />);
export const IconMinus = svg(<path d="M3.5 8h9" />);
export const IconBulb = svg(<path d="M6 12.5h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.7.6 1.1v.2h4v-.2c0-.4.2-.8.6-1.1A4.5 4.5 0 0 0 8 1.5z" />);
export const IconSpinner = ({ className }: IconProps) => (
  <svg viewBox="0 0 16 16" className={cx('h-4 w-4 animate-spin', className)} aria-hidden>
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
    <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export function Logo({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={cx('h-6 w-6', className)} aria-hidden>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="var(--accent)" />
      <path d="M8.5 8 5 12l3.5 4M15.5 8 19 12l-3.5 4M13.2 6.5l-2.4 11" fill="none" stroke="white" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DIFFICULTY_CLASS: Record<Difficulty, string> = { easy: 'text-easy', medium: 'text-medium', hard: 'text-hard' };

export function DifficultyText({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  return <span className={cx('font-medium', DIFFICULTY_CLASS[difficulty], className)}>{DIFFICULTY_LABEL[difficulty]}</span>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className={cx('rounded-full bg-panel-3 px-2.5 py-0.5 text-xs', DIFFICULTY_CLASS[difficulty])}>{DIFFICULTY_LABEL[difficulty]}</span>
  );
}

export function TagChip({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-panel-3 px-2 py-0.5 text-xs text-muted">{children}</span>;
}

export function StatusIcon({ status }: { status: ProblemStatus }) {
  if (status === 'solved') return <IconCheck className="text-ok" />;
  if (status === 'attempted') return <IconCircle className="text-warn" />;
  return <span className="inline-block h-4 w-4" />;
}

export function verdictLabel(v: Verdict): string {
  return VERDICT_LABEL[v];
}

export function VerdictText({ verdict, className }: { verdict: Verdict; className?: string }) {
  return <span className={cx('font-semibold', verdict === 'accepted' ? 'text-ok' : 'text-bad', className)}>{VERDICT_LABEL[verdict]}</span>;
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------

export function Button({
  children,
  onClick,
  variant = 'default',
  disabled,
  title,
  className,
  testId,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'default' | 'primary' | 'ghost' | 'success';
  disabled?: boolean;
  title?: string;
  className?: string;
  testId?: string;
}) {
  const styles = {
    default: 'bg-panel-3 hover:brightness-110 text-fg',
    primary: 'bg-accent text-white hover:brightness-110',
    success: 'bg-ok/15 text-ok hover:bg-ok/25',
    ghost: 'text-muted hover:text-fg hover:bg-panel-3',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      data-testid={testId}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        styles,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { id: T; label: ReactNode; testId?: string }[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cx('flex items-center gap-1 border-b border-line px-2', className)} role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === active}
          data-testid={t.testId}
          onClick={() => onChange(t.id)}
          className={cx(
            '-mb-px border-b-2 px-2.5 py-2 text-[13px] transition',
            t.id === active ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  testId,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  testId?: string;
  className?: string;
}) {
  return (
    <select
      value={value}
      data-testid={testId}
      onChange={(e) => onChange(e.target.value as T)}
      className={cx('rounded-md border border-line bg-panel-2 px-2.5 py-1.5 text-sm outline-none focus:border-accent', className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Monospace value box used for inputs/outputs in results. */
export function ValueBox({
  label,
  value,
  tone,
  testId,
  wrap = true,
}: {
  label: string;
  value: string;
  tone?: 'bad' | 'ok';
  testId?: string;
  /** false keeps lines intact (compiler output with ^^^ markers) and scrolls horizontally */
  wrap?: boolean;
}) {
  return (
    <div className="mb-3">
      <div className="mb-1 text-xs text-muted">{label}</div>
      <pre
        data-testid={testId}
        className={cx(
          'max-h-60 overflow-auto rounded-md bg-panel-2 px-3 py-2 font-mono text-[13px] leading-relaxed',
          wrap ? 'break-all whitespace-pre-wrap' : 'whitespace-pre',
          tone === 'bad' && 'text-bad',
          tone === 'ok' && 'text-ok',
        )}
      >
        {value}
      </pre>
    </div>
  );
}

export function formatRuntime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '–';
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 100) return `${ms.toFixed(1)} ms`;
  return `${Math.round(ms)} ms`;
}

export function formatMemory(kb: number | null | undefined): string {
  if (kb === null || kb === undefined) return '–';
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function timeAgo(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(ts).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
