/** Display formatting of test values, shared by main and renderer. */

import { type Json, stringifyJson } from '../core/json';
import type { DesignInput, FunctionInput, Signature, TestInput } from '../core/signature';

export const DISPLAY_LIMIT = 20_000;

export function truncate(text: string, max = DISPLAY_LIMIT): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}… (${(text.length - max).toLocaleString('en-US')} more characters)`;
}

export function formatValue(v: Json, max = DISPLAY_LIMIT): string {
  return truncate(stringifyJson(v), max);
}

export function formatInput(sig: Signature, input: TestInput, max = DISPLAY_LIMIT): { name: string; value: string }[] {
  if (sig.kind === 'design') {
    const d = input as DesignInput;
    return [
      { name: 'ops', value: formatValue(d.ops, max) },
      { name: 'args', value: formatValue(d.args, max) },
    ];
  }
  const f = input as FunctionInput;
  return sig.params.map((p) => ({ name: p.name, value: formatValue(f[p.name] ?? null, max) }));
}

/** Names of the input fields in the test case editor. */
export function inputFieldNames(sig: Signature): string[] {
  return sig.kind === 'design' ? ['ops', 'args'] : sig.params.map((p) => p.name);
}
