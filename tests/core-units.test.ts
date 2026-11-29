import { describe, expect, it } from 'vitest';
import { compareOutput, valuesEqual } from '../src/core/compare';
import { encodeJsonLines, encodeTokens } from '../src/core/encode';
import { Gen, seedFromString } from '../src/core/gen';
import { jsonEqual, parseJson, stringifyJson } from '../src/core/json';
import { cDesignPrefix, checkIdentifier, toSnakeCase } from '../src/core/naming';
import { buildDesignSignature, buildFunctionSignature, checkInput, checkValue } from '../src/core/signature';
import { parseType, typeToString } from '../src/core/types';

describe('json', () => {
  it('keeps 64-bit integers exact and small integers as numbers', () => {
    const v = parseJson('[9223372036854775807, -9223372036854775808, 42, 1.5, 2.0]') as unknown[];
    expect(v).toEqual([9223372036854775807n, -9223372036854775808n, 42, 1.5, 2]);
    expect(stringifyJson(v)).toBe('[9223372036854775807,-9223372036854775808,42,1.5,2]');
  });
  it('compares number and bigint by value', () => {
    expect(jsonEqual(5, 5n)).toBe(true);
    expect(jsonEqual([1, [2, 3]], [1, [2, 3n]])).toBe(true);
    expect(jsonEqual([1, 2], [2, 1])).toBe(false);
  });
  it('refuses non-finite numbers', () => {
    expect(() => stringifyJson([NaN])).toThrow();
  });
});

describe('types', () => {
  it('parses and prints', () => {
    for (const t of ['int', 'long[]', 'string[][]', 'ListNode', 'TreeNode[]', 'void', 'char[][]']) {
      expect(typeToString(parseType(t))).toBe(t);
    }
  });
  it('rejects unsupported types', () => {
    expect(() => parseType('int[][][]')).toThrow(/at most 2/);
    expect(() => parseType('ListNode[][]')).toThrow(/one-dimensional/);
    expect(() => parseType('void[]')).toThrow();
    expect(() => parseType('float')).toThrow(/unknown type/);
  });
});

describe('naming', () => {
  it('converts to snake_case', () => {
    expect(toSnakeCase('pairSum')).toBe('pair_sum');
    expect(toSnakeCase('getHTTPCode')).toBe('get_http_code');
    expect(toSnakeCase('maxDepth2')).toBe('max_depth2');
    expect(toSnakeCase('x')).toBe('x');
  });
  it('builds C design prefixes', () => {
    expect(cDesignPrefix('LRUCache')).toBe('lruCache');
    expect(cDesignPrefix('MinStack')).toBe('minStack');
    expect(cDesignPrefix('Trie')).toBe('trie');
  });
  it('rejects keywords of any language and harness names', () => {
    expect(checkIdentifier('nums', 'p')).toBeNull();
    expect(checkIdentifier('type', 'p')).toMatch(/reserved/);
    expect(checkIdentifier('match', 'p')).toMatch(/reserved/);
    expect(checkIdentifier('int', 'p')).toMatch(/reserved/);
    expect(checkIdentifier('bbValue', 'p')).toMatch(/bb/);
    expect(checkIdentifier('numsSize', 'p')).toMatch(/Size/);
    expect(checkIdentifier('my_var', 'p')).toMatch(/must match/);
  });
});

describe('signature', () => {
  it('validates outputParam rules', () => {
    expect(() => buildFunctionSignature({ name: 'f', params: [{ name: 'a', type: 'int' }], returns: 'void' })).toThrow(/outputParam/);
    expect(() =>
      buildFunctionSignature({ name: 'f', params: [{ name: 'a', type: 'int' }], returns: 'void', outputParam: 'a' }),
    ).toThrow(/array/);
    expect(() =>
      buildFunctionSignature({ name: 'f', params: [{ name: 'a', type: 'int[]' }], returns: 'int', outputParam: 'a' }),
    ).toThrow(/void/);
  });

  it('checks values', () => {
    const int = parseType('int');
    expect(checkValue(int, 2147483647)).toBeNull();
    expect(checkValue(int, 2147483648)).toMatch(/out of range/);
    expect(checkValue(int, 1.5)).toMatch(/integer/);
    expect(checkValue(parseType('long'), 9223372036854775807n)).toBeNull();
    expect(checkValue(parseType('long'), 9223372036854775808n)).toMatch(/out of range/);
    expect(checkValue(parseType('char'), 'ab')).toMatch(/exactly one/);
    expect(checkValue(parseType('char'), 'é')).toMatch(/ASCII/);
    expect(checkValue(parseType('string'), 'a\u0000b')).toMatch(/NUL/);
    expect(checkValue(parseType('string'), '\ud800')).toMatch(/surrogate/);
    expect(checkValue(parseType('string'), '🎉')).toBeNull();
  });

  it('checks level-order trees', () => {
    const t = parseType('TreeNode');
    expect(checkValue(t, [])).toBeNull();
    expect(checkValue(t, [1, null, 2, 3])).toBeNull();
    expect(checkValue(t, [null])).toMatch(/root/);
    expect(checkValue(t, [1, 2, null])).toMatch(/trailing/);
    expect(checkValue(t, [1, null, null, 4])).toMatch(/no parent/);
  });

  it('checks design inputs', () => {
    const sig = buildDesignSignature({
      className: 'Box',
      init: { params: [{ name: 'n', type: 'int' }] },
      methods: [{ name: 'get', params: [], returns: 'int' }],
    });
    expect(checkInput(sig, { ops: ['Box', 'get'], args: [[1], []] })).toBeNull();
    expect(checkInput(sig, { ops: ['get'], args: [[]] })).toMatch(/constructor/);
    expect(checkInput(sig, { ops: ['Box', 'nope'], args: [[1], []] })).toMatch(/unknown method/);
    expect(checkInput(sig, { ops: ['Box', 'get'], args: [[1], [5]] })).toMatch(/expected 0/);
  });
});

describe('encoding', () => {
  const sig = buildFunctionSignature({
    name: 'f',
    params: [
      { name: 's', type: 'string' },
      { name: 'grid', type: 'int[][]' },
      { name: 't', type: 'TreeNode' },
      { name: 'c', type: 'char' },
      { name: 'ok', type: 'bool' },
    ],
    returns: 'int',
  });

  it('produces the token format', () => {
    const text = encodeTokens(sig, [{ s: 'a b:é', grid: [[1, 2], []], t: [1, null, 3], c: 'x', ok: true }]);
    expect(text).toBe('1\n6:a b:é 2 2 1 2 0 3 1 # 3 120 1\n');
  });

  it('produces JSON lines', () => {
    const text = encodeJsonLines(sig, [{ s: 'x\ny', grid: [], t: [], c: '"', ok: false }]);
    expect(text).toBe('1\n["x\\ny",[],[],"\\"",false]\n');
  });

  it('refuses invalid inputs', () => {
    expect(() => encodeTokens(sig, [{ s: 'x', grid: [], t: [null], c: 'x', ok: true }])).toThrow(/test #1/);
  });
});

describe('comparison', () => {
  const sigArr = buildFunctionSignature({ name: 'f', params: [{ name: 'n', type: 'int' }], returns: 'int[][]' });
  const sigD = buildFunctionSignature({ name: 'f', params: [{ name: 'n', type: 'int' }], returns: 'double' });

  it('exact', () => {
    expect(compareOutput(sigArr, { n: 1 }, [[1, 2]], [[1, 2]], { mode: 'exact' }).ok).toBe(true);
    expect(compareOutput(sigArr, { n: 1 }, [[2, 1]], [[1, 2]], { mode: 'exact' }).ok).toBe(false);
  });
  it('unordered (outer) and nested', () => {
    expect(compareOutput(sigArr, { n: 1 }, [[3], [1, 2]], [[1, 2], [3]], { mode: 'unordered' }).ok).toBe(true);
    expect(compareOutput(sigArr, { n: 1 }, [[3], [2, 1]], [[1, 2], [3]], { mode: 'unordered' }).ok).toBe(false);
    expect(compareOutput(sigArr, { n: 1 }, [[3], [2, 1]], [[1, 2], [3]], { mode: 'unordered', nested: true }).ok).toBe(true);
    expect(compareOutput(sigArr, { n: 1 }, [[1], [1]], [[1], [2]], { mode: 'unordered' }).ok).toBe(false);
  });
  it('doubles within tolerance', () => {
    expect(compareOutput(sigD, { n: 1 }, 0.333333, 1 / 3, { mode: 'exact' }).ok).toBe(true);
    expect(compareOutput(sigD, { n: 1 }, 0.3333, 1 / 3, { mode: 'exact' }).ok).toBe(false);
    expect(compareOutput(sigD, { n: 1 }, 1000000.5, 1000000.0, { mode: 'exact' }).ok).toBe(true);
    expect(compareOutput(sigD, { n: 1 }, 'NaN', 1, { mode: 'exact' }).ok).toBe(false);
  });
  it('int answers must be integers and bool answers booleans', () => {
    expect(valuesEqual(parseType('int'), 2, 2n, 0)).toBe(true);
    expect(valuesEqual(parseType('int'), 2.5, 2, 0)).toBe(false);
    expect(valuesEqual(parseType('bool'), 1, true, 0)).toBe(false);
  });
  it('checker mode validates the type first', () => {
    const sig = buildFunctionSignature({ name: 'f', params: [{ name: 'n', type: 'int' }], returns: 'int[]' });
    const checker = (_i: unknown, out: unknown) => ((out as number[]).length === 2 ? true : 'need two numbers');
    expect(compareOutput(sig, { n: 1 }, [1, 2], [0, 0], { mode: 'checker' }, checker).ok).toBe(true);
    expect(compareOutput(sig, { n: 1 }, [1], [0, 0], { mode: 'checker' }, checker)).toEqual({ ok: false, reason: 'need two numbers' });
    expect(compareOutput(sig, { n: 1 }, 'x', [0, 0], { mode: 'checker' }, checker).ok).toBe(false);
  });
  it('design results are compared per call', () => {
    const sig = buildDesignSignature({
      className: 'Box',
      init: { params: [] },
      methods: [{ name: 'avg', params: [], returns: 'double' }],
    });
    const input = { ops: ['Box', 'avg'], args: [[], []] };
    expect(compareOutput(sig, input, [null, 0.5000001], [null, 0.5], { mode: 'exact' }).ok).toBe(true);
    expect(compareOutput(sig, input, [null, 0.6], [null, 0.5], { mode: 'exact' }).ok).toBe(false);
  });
});

describe('generator', () => {
  it('is deterministic for a seed', () => {
    const a = new Gen(seedFromString('pair-sum'));
    const b = new Gen(seedFromString('pair-sum'));
    expect(a.ints(20, -100, 100)).toEqual(b.ints(20, -100, 100));
    expect(new Gen(1).float()).not.toBe(new Gen(2).float());
  });
  it('produces values in range and distinct values', () => {
    const g = new Gen(7);
    const xs = g.ints(10000, -3, 3);
    expect(Math.min(...xs)).toBe(-3);
    expect(Math.max(...xs)).toBe(3);
    const d = g.distinctInts(500, 1, 600);
    expect(new Set(d).size).toBe(500);
    expect(d.every((x) => x >= 1 && x <= 600)).toBe(true);
  });
  it('generates valid trees of every shape', () => {
    const g = new Gen(99);
    for (const shape of ['random', 'left', 'right', 'complete'] as const) {
      for (const n of [0, 1, 2, 7, 100]) {
        const t = g.tree(n, (i) => i, shape);
        expect(checkValue(parseType('TreeNode'), t)).toBeNull();
        expect(t.filter((x) => x !== null)).toHaveLength(n);
      }
    }
  });
});

describe('harness generation', () => {
  it('leaves no template placeholders behind', async () => {
    const { harnessSource } = await import('../src/core/codegen');
    const sig = buildFunctionSignature({ name: 'f', params: [{ name: 'n', type: 'int' }], returns: 'int' });
    for (const lang of ['python', 'rust', 'c'] as const) {
      const text = harnessSource(sig, lang).content;
      expect(text, lang).not.toMatch(/__(SIG|STACK|RECURSION)__/);
    }
  });
});
