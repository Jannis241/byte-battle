/**
 * Output comparison, driven by the answer type.
 *
 * Modes:
 *   exact      deep equality (doubles within tolerance)
 *   unordered  the top-level array may be in any order; with `nested`, inner arrays too
 *   checker    a problem-specific function decides (several valid answers)
 */

import { type Json, isIntegerLike, stringifyJson, toBigInt } from './json';
import { type DesignInput, type Signature, type TestInput, answerType, checkValue, designOpReturnType } from './signature';
import type { TypeExpr } from './types';

export interface CompareSpec {
  mode: 'exact' | 'unordered' | 'checker';
  nested?: boolean;
  floatTolerance?: number;
}

/** Returns true when accepted, or a short reason why not. */
export type Checker = (input: TestInput, output: Json, expected: Json) => true | string;

export const DEFAULT_FLOAT_TOLERANCE = 1e-5;

export function valuesEqual(t: TypeExpr, a: Json, e: Json, tol: number): boolean {
  switch (t.kind) {
    case 'void':
      return a === null && e === null;
    case 'scalar':
      switch (t.name) {
        case 'int':
        case 'long':
          return isIntegerLike(a) && isIntegerLike(e) && toBigInt(a) === toBigInt(e);
        case 'double': {
          if (!isNumeric(a) || !isNumeric(e)) return false;
          const x = Number(a);
          const y = Number(e);
          return Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));
        }
        default:
          return a === e;
      }
    case 'array':
    case 'list':
    case 'tree': {
      if (!Array.isArray(a) || !Array.isArray(e) || a.length !== e.length) return false;
      const elem: TypeExpr = t.kind === 'array' ? t.elem : { kind: 'scalar', name: 'int' };
      for (let i = 0; i < a.length; i++) {
        if (t.kind === 'tree' && (a[i] === null || e[i] === null)) {
          if (a[i] !== e[i]) return false;
          continue;
        }
        if (!valuesEqual(elem, a[i]!, e[i]!, tol)) return false;
      }
      return true;
    }
  }
}

function isNumeric(v: Json): v is number | bigint {
  return typeof v === 'bigint' || (typeof v === 'number' && Number.isFinite(v));
}

/** Canonical text of a value; integer-valued numbers and bigints print the same. */
function canonicalKey(v: Json): string {
  return stringifyJson(v);
}

function sortedCopy(t: TypeExpr, v: Json[], nested: boolean): Json[] {
  let items = v;
  if (nested && t.kind === 'array' && t.elem.kind === 'array') {
    items = v.map((x) => (Array.isArray(x) ? sortedCopy(t.elem, x, false) : x));
  }
  return [...items].sort((x, y) => {
    const kx = canonicalKey(x);
    const ky = canonicalKey(y);
    return kx < ky ? -1 : kx > ky ? 1 : 0;
  });
}

export interface CompareResult {
  ok: boolean;
  reason?: string;
}

export function compareOutput(
  sig: Signature,
  input: TestInput,
  output: Json,
  expected: Json,
  spec: CompareSpec,
  checker?: Checker,
): CompareResult {
  const tol = spec.floatTolerance ?? DEFAULT_FLOAT_TOLERANCE;

  if (sig.kind === 'design') {
    const d = input as DesignInput;
    if (!Array.isArray(output)) return { ok: false, reason: 'output is not an array' };
    if (!Array.isArray(expected)) throw new Error('expected output of a design test must be an array');
    if (output.length !== expected.length) return { ok: false, reason: 'wrong number of results' };
    for (let i = 0; i < d.ops.length; i++) {
      const t = designOpReturnType(sig, d.ops[i]!, i);
      if (!valuesEqual(t, output[i]!, expected[i]!, tol)) {
        return { ok: false, reason: `result of call #${i + 1} (${d.ops[i]}) differs` };
      }
    }
    return { ok: true };
  }

  const t = answerType(sig);
  if (spec.mode === 'checker') {
    if (!checker) throw new Error('compare mode "checker" requires a checker function');
    const typeErr = checkValue(t, output, 'output');
    if (typeErr) return { ok: false, reason: typeErr };
    const r = checker(input, output, expected);
    return r === true ? { ok: true } : { ok: false, reason: r };
  }
  if (spec.mode === 'unordered') {
    if (!Array.isArray(output)) return { ok: false, reason: 'output is not an array' };
    if (!Array.isArray(expected)) throw new Error('expected output for unordered comparison must be an array');
    if (t.kind !== 'array') throw new Error('unordered comparison needs an array answer type');
    const ok = valuesEqual(t, sortedCopy(t, output, !!spec.nested), sortedCopy(t, expected, !!spec.nested), tol);
    return ok ? { ok } : { ok, reason: 'output differs from expected (order ignored)' };
  }
  return valuesEqual(t, output, expected, tol) ? { ok: true } : { ok: false };
}
