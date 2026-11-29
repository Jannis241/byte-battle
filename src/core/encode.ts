/**
 * Encodes test inputs for the language harnesses.
 *
 * Python harness: one JSON document per line (fast to parse with the json module).
 * Rust / C harness: a whitespace-separated token stream that is trivial to parse
 * without any JSON library:
 *   int/long/double  -> decimal literal
 *   bool             -> 1 / 0
 *   char             -> ASCII code
 *   string           -> <utf8ByteLength>:<raw bytes>
 *   array / list     -> <length> followed by the elements
 *   tree             -> <length> followed by level-order entries, '#' for null
 * The first token of the file is the number of test cases.
 * Design inputs: <opCount>, then per op: <opIndex> (0 = constructor, i = method i-1) and its args.
 */

import { type Json, stringifyJson } from './json';
import { type DesignInput, type FunctionInput, type Signature, type TestInput, checkInput } from './signature';
import type { TypeExpr } from './types';

function pushValue(t: TypeExpr, v: Json, out: string[]): void {
  switch (t.kind) {
    case 'scalar':
      switch (t.name) {
        case 'int':
        case 'long':
          out.push(String(v));
          return;
        case 'double':
          out.push(String(typeof v === 'bigint' ? Number(v) : (v as number)));
          return;
        case 'bool':
          out.push(v ? '1' : '0');
          return;
        case 'char':
          out.push(String((v as string).charCodeAt(0)));
          return;
        case 'string': {
          const s = v as string;
          out.push(`${Buffer.byteLength(s, 'utf8')}:${s}`);
          return;
        }
      }
      return;
    case 'array': {
      const a = v as Json[];
      out.push(String(a.length));
      for (const x of a) pushValue(t.elem, x, out);
      return;
    }
    case 'list': {
      const a = v as Json[];
      out.push(String(a.length));
      for (const x of a) out.push(String(x));
      return;
    }
    case 'tree': {
      const a = v as Json[];
      out.push(String(a.length));
      for (const x of a) out.push(x === null ? '#' : String(x));
      return;
    }
    case 'void':
      throw new Error('cannot encode a void value');
  }
}

function assertValid(sig: Signature, input: TestInput, index: number): void {
  const err = checkInput(sig, input);
  if (err) throw new Error(`test #${index + 1}: ${err}`);
}

export function encodeTokens(sig: Signature, inputs: TestInput[]): string {
  const lines: string[] = [String(inputs.length)];
  inputs.forEach((input, idx) => {
    assertValid(sig, input, idx);
    const out: string[] = [];
    if (sig.kind === 'function') {
      const inp = input as FunctionInput;
      for (const p of sig.params) pushValue(p.type, inp[p.name]!, out);
    } else {
      const d = input as DesignInput;
      out.push(String(d.ops.length));
      d.ops.forEach((op, i) => {
        const methodIndex = i === 0 ? -1 : sig.methods.findIndex((m) => m.name === op);
        const params = i === 0 ? sig.init.params : sig.methods[methodIndex]!.params;
        out.push(String(methodIndex + 1));
        params.forEach((p, j) => pushValue(p.type, d.args[i]![j]!, out));
      });
    }
    lines.push(out.join(' '));
  });
  return lines.join('\n') + '\n';
}

export function encodeJsonLines(sig: Signature, inputs: TestInput[]): string {
  const lines: string[] = [String(inputs.length)];
  inputs.forEach((input, idx) => {
    assertValid(sig, input, idx);
    if (sig.kind === 'function') {
      const inp = input as FunctionInput;
      lines.push(stringifyJson(sig.params.map((p) => inp[p.name])));
    } else {
      const d = input as DesignInput;
      lines.push(stringifyJson({ ops: d.ops, args: d.args }));
    }
  });
  return lines.join('\n') + '\n';
}
