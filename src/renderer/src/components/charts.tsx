/**
 * Small SVG charts: strip (values on a log axis), growth (log-log scatter with fitted
 * curves) and the activity heatmap. Every mark has a hover tooltip.
 */

import { type ReactNode, useCallback, useState } from 'react';
import type { Lang } from '../../../shared/api';

export const LANG_COLOR: Record<Lang, string> = { python: 'var(--series-1)', rust: 'var(--series-2)', c: 'var(--series-3)' };

// ---------------------------------------------------------------------------
// tooltip
// ---------------------------------------------------------------------------

export function useTooltip() {
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);
  const show = useCallback((e: React.MouseEvent, content: ReactNode) => setTip({ x: e.clientX, y: e.clientY, content }), []);
  const hide = useCallback(() => setTip(null), []);
  const node = tip ? (
    <div
      className="pointer-events-none fixed z-[60] max-w-72 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs shadow-xl"
      style={{ left: tip.x + 12, top: tip.y + 12 }}
      data-testid="chart-tooltip"
    >
      {tip.content}
    </div>
  ) : null;
  return { node, show, hide };
}

// ---------------------------------------------------------------------------
// scales
// ---------------------------------------------------------------------------

function logScale(min: number, max: number, from: number, to: number) {
  const a = Math.log10(min);
  const b = Math.log10(max);
  return (v: number) => from + ((Math.log10(Math.max(v, min)) - a) / (b - a || 1)) * (to - from);
}

/** Ticks at 1, 2, 5 × 10^k inside [min, max], thinned to at most `max` ticks. */
function logTicks(min: number, max: number, count = 6): number[] {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= min && v <= max) out.push(v);
    }
  }
  if (out.length <= count) return out;
  const decades = out.filter((v) => Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9);
  return decades.length >= 2 ? decades : [out[0]!, out[out.length - 1]!];
}

/** Ticks for byte values (in units of `unit` bytes): 1, 10, 100 KB / MB … so labels stay round. */
export function byteTicks(unit = 1) {
  return (min: number, max: number): number[] => {
    const out: number[] = [];
    for (const p of [1, 1024, 1024 ** 2, 1024 ** 3]) {
      for (const m of [1, 10, 100]) {
        const v = (m * p) / unit;
        if (v >= min && v <= max) out.push(v);
      }
    }
    return out.length >= 2 ? out : logTicks(min, max);
  };
}

export function formatNs(ns: number): string {
  if (ns < 1_000) return `${Math.round(ns)} ns`;
  if (ns < 1_000_000) return `${+(ns / 1_000).toPrecision(3)} µs`;
  if (ns < 1_000_000_000) return `${+(ns / 1_000_000).toPrecision(3)} ms`;
  return `${+(ns / 1_000_000_000).toPrecision(3)} s`;
}

export function formatBytes(b: number): string {
  if (b < 1024) return `${Math.round(b)} B`;
  if (b < 1024 * 1024) return `${+(b / 1024).toPrecision(3)} KB`;
  return `${+(b / 1024 / 1024).toPrecision(3)} MB`;
}

export function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

// ---------------------------------------------------------------------------
// strip chart
// ---------------------------------------------------------------------------

export interface StripMark {
  key: string;
  value: number;
  color: string;
  shape: 'diamond' | 'ring' | 'dot';
  label?: string;
  tooltip: ReactNode;
}

/** Values on one logarithmic axis (runtime or memory next to references). */
export function StripChart({
  marks,
  format,
  ticks = logTicks,
  testId,
}: {
  marks: StripMark[];
  format: (v: number) => string;
  ticks?: (min: number, max: number) => number[];
  testId?: string;
}) {
  const tip = useTooltip();
  const values = marks.map((m) => m.value).filter((v) => v > 0);
  if (values.length === 0) return null;
  const min = Math.min(...values) / 1.6;
  const max = Math.max(...values) * 1.6;
  const W = 560;
  const H = 64;
  const x = logScale(min, max, 16, W - 16);
  const axisY = 40;
  const order = { ring: 0, diamond: 1, dot: 2 }; // the highlighted mark is drawn last
  return (
    <div className="relative" data-testid={testId}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img">
        <line x1={16} x2={W - 16} y1={axisY} y2={axisY} stroke="var(--axis)" strokeWidth={1} />
        {ticks(min, max).map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={axisY} y2={axisY + 4} stroke="var(--axis)" />
            <text x={x(t)} y={axisY + 16} textAnchor="middle" className="fill-faint text-[10px] tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}
        {[...marks]
          .sort((a, b) => order[a.shape] - order[b.shape])
          .map((m) => {
            const cx = x(m.value);
            const cy = axisY - 12;
            const events = { onMouseMove: (e: React.MouseEvent) => tip.show(e, m.tooltip), onMouseLeave: tip.hide };
            return (
              <g key={m.key} {...events} className="cursor-default">
                {/* larger invisible hit target */}
                <circle cx={cx} cy={cy} r={10} fill="transparent" />
                {m.shape === 'diamond' && (
                  <rect x={cx - 5} y={cy - 5} width={10} height={10} rx={1.5} transform={`rotate(45 ${cx} ${cy})`} fill={m.color} stroke="var(--panel)" strokeWidth={2} />
                )}
                {m.shape === 'ring' && <circle cx={cx} cy={cy} r={4} fill="var(--panel)" stroke={m.color} strokeWidth={2} />}
                {m.shape === 'dot' && <circle cx={cx} cy={cy} r={6.5} fill={m.color} stroke="var(--panel)" strokeWidth={2} />}
                {m.label && (
                  <text x={cx} y={cy - 12} textAnchor="middle" className="fill-fg text-[11px] font-medium">
                    {m.label}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------------
// growth chart
// ---------------------------------------------------------------------------

export interface GrowthSeries {
  name: string;
  color: string;
  points: { n: number; value: number }[];
  /** The fitted curve, evaluated at n. */
  curve?: (n: number) => number;
}

/** Measured values over input size on log-log axes, with fitted curves. */
export function GrowthChart({
  series,
  format,
  floor,
  ticks = (a: number, b: number) => logTicks(a, b, 5),
  testId,
}: {
  series: GrowthSeries[];
  format: (v: number) => string;
  floor: number;
  ticks?: (min: number, max: number) => number[];
  testId?: string;
}) {
  const tip = useTooltip();
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return null;
  const nMin = Math.min(...all.map((p) => p.n));
  const nMax = Math.max(...all.map((p) => p.n));
  const vMin = Math.max(floor / 4, Math.min(...all.map((p) => p.value)) / 1.5);
  const vMax = Math.max(vMin * 10, Math.max(...all.map((p) => p.value)) * 1.5);
  const W = 520;
  const H = 220;
  const L = 56;
  const R = 12;
  const T = 10;
  const B = 34;
  const x = logScale(nMin === nMax ? nMin / 2 : nMin, nMax, L, W - R);
  const y = logScale(vMin, vMax, H - B, T);
  const clampY = (v: number) => y(Math.min(vMax, Math.max(vMin, v)));
  return (
    <div className="relative" data-testid={testId}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img">
        {ticks(vMin, vMax).map((t) => (
          <g key={`y${t}`}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
            <text x={L - 6} y={y(t) + 3} textAnchor="end" className="fill-faint text-[10px] tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--axis)" />
        {logTicks(nMin, nMax, 6).map((t) => (
          <text key={`x${t}`} x={x(t)} y={H - B + 14} textAnchor="middle" className="fill-faint text-[10px] tabular-nums">
            {formatCount(t)}
          </text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="fill-muted text-[10px]">
          input size n
        </text>
        {series.map((s) => {
          if (!s.curve || s.points.length < 2) return null;
          const lo = Math.min(...s.points.map((p) => p.n));
          const hi = Math.max(...s.points.map((p) => p.n));
          const steps = 48;
          const d = Array.from({ length: steps + 1 }, (_, i) => lo * (hi / lo) ** (i / steps))
            .map((n, i) => `${i ? 'L' : 'M'}${x(n).toFixed(1)},${clampY(s.curve!(n)).toFixed(1)}`)
            .join('');
          return <path key={`c${s.name}`} d={d} fill="none" stroke={s.color} strokeWidth={2} strokeOpacity={0.55} />;
        })}
        {series.flatMap((s) =>
          s.points.map((p) => (
            <g
              key={`${s.name}${p.n}`}
              onMouseMove={(e) =>
                tip.show(
                  e,
                  <>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-muted">
                      n = {formatCount(p.n)} · {format(p.value)}
                    </div>
                  </>,
                )
              }
              onMouseLeave={tip.hide}
            >
              <circle cx={x(p.n)} cy={clampY(p.value)} r={9} fill="transparent" />
              <circle cx={x(p.n)} cy={clampY(p.value)} r={4} fill={s.color} stroke="var(--panel)" strokeWidth={2} />
            </g>
          )),
        )}
      </svg>
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------------
// heatmap
// ---------------------------------------------------------------------------

const HEAT = ['var(--heat-0)', 'var(--heat-1)', 'var(--heat-2)', 'var(--heat-3)', 'var(--heat-4)'];
const HEAT_LEGEND = ['none', '1', '2–3', '4–6', '7+'];

function heatStep(count: number): number {
  return count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
}

/** Submissions per day, one column per week (Monday on top). `days` starts on a Monday. */
export function ActivityHeatmap({ days }: { days: { day: string; submissions: number; accepted: number }[] }) {
  const tip = useTooltip();
  const cell = 11;
  const gap = 3;
  const left = 26;
  const top = 16;
  const weeks = Math.ceil(days.length / 7);
  const W = left + weeks * (cell + gap);
  const H = top + 7 * (cell + gap);
  const date = (day: string) => {
    const [yy, mm, dd] = day.split('-').map(Number) as [number, number, number];
    return new Date(yy, mm - 1, dd);
  };
  const months: { col: number; label: string }[] = [];
  days.forEach((d, i) => {
    if (i % 7 === 0) {
      const dt = date(d.day);
      const label = dt.toLocaleDateString('en-US', { month: 'short' });
      if (months.length === 0 || months[months.length - 1]!.label !== label) months.push({ col: i / 7, label });
    }
  });
  return (
    <div className="relative" data-testid="activity-heatmap">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img">
        {months
          .filter((m, i) => i > 0 || m.col < weeks - 2)
          .map((m) => (
            <text key={`${m.col}${m.label}`} x={left + m.col * (cell + gap)} y={10} className="fill-faint text-[9px]">
              {m.label}
            </text>
          ))}
        {['Mon', 'Wed', 'Fri'].map((label, i) => (
          <text key={label} x={0} y={top + (i * 2) * (cell + gap) + cell - 2} className="fill-faint text-[9px]">
            {label}
          </text>
        ))}
        {days.map((d, i) => {
          const col = Math.floor(i / 7);
          const row = i % 7;
          return (
            <rect
              key={d.day}
              x={left + col * (cell + gap)}
              y={top + row * (cell + gap)}
              width={cell}
              height={cell}
              rx={2.5}
              fill={HEAT[heatStep(d.submissions)]}
              onMouseMove={(e) =>
                tip.show(
                  e,
                  <>
                    <div className="font-medium">
                      {d.submissions === 0 ? 'No submissions' : `${d.submissions} submission${d.submissions === 1 ? '' : 's'}`}
                      {d.accepted > 0 && `, ${d.accepted} accepted`}
                    </div>
                    <div className="text-muted">{date(d.day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div>
                  </>,
                )
              }
              onMouseLeave={tip.hide}
            />
          );
        })}
      </svg>
      <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-faint">
        Less
        {HEAT.map((c, i) => (
          <span key={c} className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: c }} title={`${HEAT_LEGEND[i]} submissions`} />
        ))}
        More
      </div>
      {tip.node}
    </div>
  );
}
