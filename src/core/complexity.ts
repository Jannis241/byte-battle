/**
 * Estimating time / memory complexity from measurements at growing input sizes.
 * No Node dependencies (shared with the renderer for drawing the fitted curves).
 *
 * Each candidate class f(n) is fitted as  value ≈ a·f(n) + b  (a, b ≥ 0) by least
 * squares on the relative error, so small and large sizes count alike. The class
 * with the smallest error wins; a simpler class wins when it is almost as good,
 * because noise makes faster-growing curves fit a little better than they should.
 */

export type ComplexityClass = 'O(1)' | 'O(log n)' | 'O(n)' | 'O(n log n)' | 'O(n²)' | 'O(n² log n)' | 'O(n³)' | 'O(2ⁿ)' | 'O(n·2ⁿ)';

export const COMPLEXITY_CLASSES: { label: ComplexityClass; f: (n: number) => number }[] = [
  { label: 'O(1)', f: () => 1 },
  { label: 'O(log n)', f: (n) => Math.log2(Math.max(2, n)) },
  { label: 'O(n)', f: (n) => n },
  { label: 'O(n log n)', f: (n) => n * Math.log2(Math.max(2, n)) },
  { label: 'O(n²)', f: (n) => n * n },
  { label: 'O(n² log n)', f: (n) => n * n * Math.log2(Math.max(2, n)) },
  { label: 'O(n³)', f: (n) => n * n * n },
  { label: 'O(2ⁿ)', f: (n) => 2 ** Math.min(n, 1000) },
  { label: 'O(n·2ⁿ)', f: (n) => n * 2 ** Math.min(n, 1000) },
];

export interface Sample {
  n: number;
  /** Nanoseconds or bytes. */
  value: number;
}

export interface Fit {
  label: ComplexityClass;
  a: number;
  b: number;
  /** Root mean square of the relative error. */
  error: number;
}

export interface ComplexityEstimate {
  /** null when there were too few usable measurements. */
  label: ComplexityClass | null;
  confidence: 'high' | 'medium' | 'low';
  fits: Fit[];
  /** Why the estimate is uncertain, if it is. */
  note?: string;
}

/** Evaluates a fit at size n. */
export function fitValue(fit: Pick<Fit, 'label' | 'a' | 'b'>, n: number): number {
  const c = COMPLEXITY_CLASSES.find((x) => x.label === fit.label)!;
  return fit.label === 'O(1)' ? fit.b : fit.a * c.f(n) + fit.b;
}

function fitOne(label: ComplexityClass, f: (n: number) => number, samples: Sample[], floor: number): Fit {
  const w = samples.map((s) => 1 / Math.max(s.value, floor) ** 2);
  const x = samples.map((s) => f(s.n));
  const y = samples.map((s) => s.value);
  const sum = (g: (i: number) => number) => samples.reduce((acc, _, i) => acc + g(i), 0);
  const Sw = sum((i) => w[i]!);
  const Swy = sum((i) => w[i]! * y[i]!);
  let a = 0;
  let b = Swy / Sw;
  if (label !== 'O(1)') {
    const Swx = sum((i) => w[i]! * x[i]!);
    const Swxx = sum((i) => w[i]! * x[i]! * x[i]!);
    const Swxy = sum((i) => w[i]! * x[i]! * y[i]!);
    const det = Sw * Swxx - Swx * Swx;
    if (det > 0 && Number.isFinite(det)) {
      a = (Sw * Swxy - Swx * Swy) / det;
      b = (Swxx * Swy - Swx * Swxy) / det;
    }
    if (!(b >= 0)) {
      b = 0;
      a = Swxx > 0 ? Swxy / Swxx : 0;
    }
    if (!(a >= 0)) {
      a = 0;
      b = Swy / Sw;
    }
  }
  const error = Math.sqrt(sum((i) => (((label === 'O(1)' ? b : a * x[i]! + b) - y[i]!) / Math.max(y[i]!, floor)) ** 2) / samples.length);
  return { label, a, b, error };
}

/**
 * @param floor values below this are noise (e.g. 2 µs for time, 1 KB for memory);
 *              they are compared on an absolute instead of a relative scale
 * @param slack how much worse (absolute relative error) a simpler class may fit and
 *              still win. Memory needs more: allocators and hash tables grow in steps,
 *              which makes linear memory look slightly super-linear.
 */
export function fitComplexity(samples: Sample[], floor: number, slack = 0.02): ComplexityEstimate {
  const usable = samples.filter((s) => Number.isFinite(s.value) && s.value >= 0 && s.n >= 1);
  const sizes = new Set(usable.map((s) => s.n));
  if (sizes.size < 4) return { label: null, confidence: 'low', fits: [], note: 'Too few input sizes could be measured.' };

  const fits = COMPLEXITY_CLASSES.map((c) => fitOne(c.label, c.f, usable, floor));
  const sorted = [...fits].sort((x, y) => x.error - y.error);
  const best = sorted[0]!;
  // the simplest class whose error is close to the best one
  const order = COMPLEXITY_CLASSES.map((c) => c.label);
  // calibrated on real runs: cache and page-fault effects make linear code fit
  // n log n up to ~1.4× better, genuine n log n code fits ≥ 1.8× better than n
  const tolerance = best.error * 1.6 + slack;
  const chosen = fits.filter((f) => f.error <= tolerance).sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label))[0]!;

  const maxValue = Math.max(...usable.map((s) => s.value));
  if (maxValue < floor * 4) {
    return {
      label: chosen.label === 'O(1)' || chosen.label === 'O(log n)' ? chosen.label : 'O(1)',
      confidence: 'low',
      fits,
      note: 'The measured values are too small to tell the growth apart.',
    };
  }
  const runnerUp = fits.filter((f) => f.label !== chosen.label).sort((x, y) => x.error - y.error)[0]!;
  const separation = runnerUp.error / Math.max(chosen.error, 1e-9);
  const confidence = chosen.error < 0.15 && separation > 1.8 ? 'high' : chosen.error < 0.3 ? 'medium' : 'low';
  const note =
    confidence === 'high'
      ? undefined
      : chosen.error >= 0.3
        ? 'The measurements are noisy (other programs running?) – try again.'
        : `${runnerUp.label} fits almost as well.`;
  return { label: chosen.label, confidence, fits, ...(note ? { note } : {}) };
}

/**
 * Input sizes for a complexity measurement: roughly geometric from `min` to `max`,
 * at most `count` distinct integers. Small ranges (exponential problems) use the
 * largest consecutive sizes, where the growth is measurable.
 */
export function planSizes(min: number, max: number, count = 10): number[] {
  const lo = Math.max(1, Math.floor(min));
  const hi = Math.max(lo, Math.floor(max));
  if (hi - lo + 1 <= count) return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  if (hi <= 64) return Array.from({ length: count }, (_, i) => hi - count + 1 + i);
  const out = new Set<number>();
  for (let i = 0; i < count; i++) out.add(Math.round(lo * (hi / lo) ** (i / (count - 1))));
  return [...out].sort((a, b) => a - b);
}
