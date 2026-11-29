/**
 * JSON helpers that keep 64-bit integers exact.
 *
 * Integers that fit into a JS number safely stay `number`; larger ones become
 * `bigint`. Everything else behaves like the built-in JSON functions.
 */

export type Json = null | boolean | number | bigint | string | Json[] | { [key: string]: Json };

const INTEGER_LITERAL = /^-?\d+$/;

interface ReviverContext {
  source?: string;
}

export function parseJson(text: string): Json {
  return JSON.parse(text, function (this: unknown, _key: string, value: unknown, ctx?: ReviverContext) {
    if (typeof value === 'number' && ctx?.source !== undefined && INTEGER_LITERAL.test(ctx.source)) {
      return Number.isSafeInteger(value) ? value : BigInt(ctx.source);
    }
    return value;
  } as (key: string, value: unknown) => unknown) as Json;
}

type RawJsonFn = (text: string) => unknown;
const rawJSON: RawJsonFn | undefined = (JSON as unknown as { rawJSON?: RawJsonFn }).rawJSON;

function bigintReplacer(_key: string, value: unknown): unknown {
  if (typeof value === 'bigint') {
    if (!rawJSON) throw new Error('JSON.rawJSON is not available in this runtime');
    return rawJSON(value.toString());
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error(`cannot serialize non-finite number ${value} as JSON`);
  }
  return value;
}

/** Compact JSON on a single line (newlines inside strings are escaped). */
export function stringifyJson(value: unknown): string {
  const s = JSON.stringify(value, bigintReplacer);
  if (s === undefined) throw new Error('value is not JSON-serializable');
  return s;
}

/** Deep structural equality on parsed JSON values (number 2 equals bigint 2n). */
export function jsonEqual(a: Json, b: Json): boolean {
  if (isIntegerLike(a) && isIntegerLike(b)) return toBigInt(a) === toBigInt(b);
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!jsonEqual(a[i]!, b[i]!)) return false;
    return true;
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (const k of ka) {
      if (!(k in b)) return false;
      if (!jsonEqual((a as Record<string, Json>)[k]!, (b as Record<string, Json>)[k]!)) return false;
    }
    return true;
  }
  return a === b;
}

export function isIntegerLike(v: unknown): v is number | bigint {
  return typeof v === 'bigint' || (typeof v === 'number' && Number.isInteger(v));
}

export function toBigInt(v: number | bigint): bigint {
  return typeof v === 'bigint' ? v : BigInt(v);
}
