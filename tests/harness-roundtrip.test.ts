/**
 * Every supported type must survive the trip
 *   TypeScript encoder -> harness reader -> user function (identity) -> harness writer -> JSON parser
 * unchanged, in every language. This guards the whole serialization layer.
 */

import { describe, expect, it } from 'vitest';
import { starterCode } from '../src/core/codegen';
import { Gen } from '../src/core/gen';
import { type Json, jsonEqual, parseJson, stringifyJson } from '../src/core/json';
import { LANGS, type Lang } from '../src/core/lang';
import { executeSolution } from '../src/core/runner';
import { buildDesignSignature, buildFunctionSignature, checkValue, type Signature, type TestInput } from '../src/core/signature';
import { parseType, type TypeExpr } from '../src/core/types';
import { BB_RUN, CACHE_DIR, requireAllToolchains, toolchains } from './helpers';

requireAllToolchains();

const g = new Gen(12345);

const STRINGS = [
  '',
  'hello world',
  'with "quotes" and \\ backslash',
  'line1\nline2\ttab\r',
  'héllo wörld – 日本語 🎉',
  ':starts with colon',
  '12:34',
  '#',
  '  leading and trailing  ',
  '\u0001\u001f control',
];

const CHARS = ['a', 'Z', '0', ' ', '"', '\\', '~', '\t', '\n', '#', ':'];

function sampleScalar(name: string): Json[] {
  switch (name) {
    case 'int':
      return [0, 1, -1, 2147483647, -2147483648, ...g.ints(3, -1e9, 1e9)];
    case 'long':
      return [0, -1, 9223372036854775807n, -9223372036854775808n, 9007199254740993n, 4294967296, ...g.ints(2, -1e15, 1e15)];
    case 'double':
      return [0, 0.1, -2.5, 1e-9, 123456789.123, 1e20, 3.141592653589793, 5, -0.30000000000000004, 2.2250738585072014e-308];
    case 'bool':
      return [true, false];
    case 'char':
      return CHARS;
    case 'string':
      return STRINGS;
  }
  throw new Error(name);
}

function sampleValues(t: TypeExpr): Json[] {
  switch (t.kind) {
    case 'scalar':
      return sampleScalar(t.name);
    case 'list':
      return [[], [1], [1, 2, 3], [-5, 0, 2147483647, -2147483648], g.ints(50, -100, 100)];
    case 'tree':
      return [[], [1], [1, null, 2], [1, 2, 3, null, 4, null, 5], g.tree(40, () => g.int(-1000, 1000)), g.tree(10, (i) => i, 'left')];
    case 'array': {
      const inner = sampleValues(t.elem);
      const pick = () => g.array(g.int(1, 6), () => g.pick(inner));
      return [[], [inner[0]!], inner.slice(0, 8), pick(), pick()];
    }
    case 'void':
      return [];
  }
}

const TYPES = [
  'int', 'long', 'double', 'bool', 'char', 'string',
  'int[]', 'long[]', 'double[]', 'bool[]', 'char[]', 'string[]',
  'int[][]', 'long[][]', 'double[][]', 'bool[][]', 'char[][]', 'string[][]',
  'ListNode', 'TreeNode', 'ListNode[]', 'TreeNode[]',
];

function identityCode(sig: Signature, lang: Lang): string {
  const starter = starterCode(sig, lang);
  if (lang === 'python') return starter.replace('pass', 'return x');
  if (lang === 'rust') return starter.replace('todo!()', 'x');
  // C: fill in the body according to the shape of the signature
  const t = (sig as { returns: TypeExpr }).returns;
  const depth = t.kind === 'array' ? (t.elem.kind === 'array' ? 2 : 1) : 0;
  const body =
    depth === 0
      ? 'return x;'
      : depth === 1
        ? '*returnSize = xSize; return x;'
        : '*returnSize = xSize; *returnColumnSizes = xColSize; return x;';
  return starter.replace('{\n    \n}', `{\n    ${body}\n}`);
}

async function run(sig: Signature, lang: Lang, code: string, inputs: TestInput[]) {
  const r = await executeSolution({
    sig,
    lang,
    code,
    inputs,
    timeLimitMs: 10_000,
    memoryLimitMb: 512,
    toolchains,
    cacheDir: CACHE_DIR,
    bbRun: BB_RUN,
  });
  if (r.kind !== 'ran' || r.failure || r.lateFailure) {
    throw new Error(`${lang}: ${r.kind} ${r.compileOutput ?? r.message ?? ''} ${JSON.stringify(r.failure ?? r.lateFailure ?? '')}`);
  }
  return r.outputs.map((o) => o.text);
}

describe.each(LANGS)('round trip (%s)', (lang) => {
  it.each(TYPES)('identity function for %s', async (typeName) => {
    const t = parseType(typeName);
    const sig = buildFunctionSignature({ name: 'echo', params: [{ name: 'x', type: typeName }], returns: typeName });
    const values = sampleValues(t);
    for (const v of values) expect(checkValue(t, v), stringifyJson(v)).toBeNull();
    const outputs = await run(sig, lang, identityCode(sig, lang), values.map((x) => ({ x })));
    expect(outputs).toHaveLength(values.length);
    outputs.forEach((text, i) => {
      const parsed = parseJson(text);
      if (!jsonEqual(parsed, values[i]!)) {
        throw new Error(`${lang} ${typeName}: sent ${stringifyJson(values[i])}, got ${text}`);
      }
    });
  });

  it('in-place output parameter (1-D and 2-D)', async () => {
    const sig1 = buildFunctionSignature({
      name: 'fill',
      params: [{ name: 'nums', type: 'int[]' }, { name: 'v', type: 'int' }],
      returns: 'void',
      outputParam: 'nums',
    });
    const code1: Record<Lang, string> = {
      python: 'class Solution:\n    def fill(self, nums, v):\n        for i in range(len(nums)):\n            nums[i] = v\n',
      rust: 'impl Solution {\n    pub fn fill(nums: &mut Vec<i32>, v: i32) {\n        for x in nums.iter_mut() { *x = v; }\n    }\n}\n',
      c: 'void fill(int* nums, int numsSize, int v) {\n    for (int i = 0; i < numsSize; i++) nums[i] = v;\n}\n',
    };
    expect(starterCode(sig1, lang)).toContain(lang === 'c' ? 'void fill(int* nums, int numsSize, int v)' : 'fill');
    const out1 = await run(sig1, lang, code1[lang], [{ nums: [1, 2, 3], v: 7 }, { nums: [], v: 1 }]);
    expect(out1).toEqual(['[7,7,7]', '[]']);

    const sig2 = buildFunctionSignature({
      name: 'mark',
      params: [{ name: 'grid', type: 'char[][]' }, { name: 'c', type: 'char' }],
      returns: 'void',
      outputParam: 'grid',
    });
    const code2: Record<Lang, string> = {
      python: 'class Solution:\n    def mark(self, grid, c):\n        for row in grid:\n            for j in range(len(row)):\n                row[j] = c\n',
      rust: 'impl Solution {\n    pub fn mark(grid: &mut Vec<Vec<char>>, c: char) {\n        for row in grid.iter_mut() { for x in row.iter_mut() { *x = c; } }\n    }\n}\n',
      c: 'void mark(char** grid, int gridSize, int* gridColSize, char c) {\n    for (int i = 0; i < gridSize; i++) for (int j = 0; j < gridColSize[i]; j++) grid[i][j] = c;\n}\n',
    };
    const out2 = await run(sig2, lang, code2[lang], [{ grid: [['a', 'b'], ['c'], []], c: '#' }]);
    expect(out2).toEqual(['[["#","#"],["#"],[]]']);
  });

  it('design class with constructor, value and void methods', async () => {
    const sig = buildDesignSignature({
      className: 'Store',
      init: { params: [{ name: 'start', type: 'int' }] },
      methods: [
        { name: 'get', params: [], returns: 'int' },
        { name: 'add', params: [{ name: 'delta', type: 'int' }], returns: 'void' },
        { name: 'history', params: [], returns: 'int[]' },
        { name: 'label', params: [{ name: 'text', type: 'string' }], returns: 'string' },
      ],
    });
    const code: Record<Lang, string> = {
      python: [
        'class Store:',
        '    def __init__(self, start: int):',
        '        self.v = start',
        '        self.h = [start]',
        '    def get(self) -> int:',
        '        return self.v',
        '    def add(self, delta: int) -> None:',
        '        self.v += delta',
        '        self.h.append(self.v)',
        '    def history(self) -> List[int]:',
        '        return self.h',
        '    def label(self, text: str) -> str:',
        '        return text + "=" + str(self.v)',
        '',
      ].join('\n'),
      rust: [
        'struct Store { v: i32, h: Vec<i32> }',
        'impl Store {',
        '    fn new(start: i32) -> Self { Store { v: start, h: vec![start] } }',
        '    fn get(&self) -> i32 { self.v }',
        '    fn add(&mut self, delta: i32) { self.v += delta; self.h.push(self.v); }',
        '    fn history(&mut self) -> Vec<i32> { self.h.clone() }',
        '    fn label(&mut self, text: String) -> String { format!("{}={}", text, self.v) }',
        '}',
        '',
      ].join('\n'),
      c: [
        'typedef struct { int v; int h[100]; int n; } Store;',
        'Store* storeCreate(int start) { Store* s = malloc(sizeof(Store)); s->v = start; s->n = 0; s->h[s->n++] = start; return s; }',
        'int storeGet(Store* obj) { return obj->v; }',
        'void storeAdd(Store* obj, int delta) { obj->v += delta; obj->h[obj->n++] = obj->v; }',
        'int* storeHistory(Store* obj, int* returnSize) { int* r = malloc(sizeof(int) * obj->n); memcpy(r, obj->h, sizeof(int) * obj->n); *returnSize = obj->n; return r; }',
        'char* storeLabel(Store* obj, char* text) { char* r = malloc(strlen(text) + 32); sprintf(r, "%s=%d", text, obj->v); return r; }',
        'void storeFree(Store* obj) { free(obj); }',
        '',
      ].join('\n'),
    };
    const starter = starterCode(sig, lang);
    if (lang === 'c') {
      for (const fn of ['Store* storeCreate(int start)', 'int storeGet(Store* obj)', 'void storeAdd(Store* obj, int delta)', 'int* storeHistory(Store* obj, int* returnSize)', 'char* storeLabel(Store* obj, char* text)', 'void storeFree(Store* obj)']) {
        expect(starter).toContain(fn);
      }
    }
    const out = await run(sig, lang, code[lang], [
      { ops: ['Store', 'get', 'add', 'add', 'get', 'history', 'label'], args: [[5], [], [3], [-10], [], [], ['x y']] },
      { ops: ['Store'], args: [[0]] },
    ]);
    expect(out).toEqual(['[null,5,null,null,-2,[5,8,-2],"x y=-2"]', '[null]']);
  });

  it('starter code compiles for every type, for in-place functions and for design classes', async () => {
    const sigs: Signature[] = TYPES.map((t) =>
      buildFunctionSignature({ name: 'solve', params: [{ name: 'x', type: t }, { name: 'k', type: 'int' }], returns: t }),
    );
    sigs.push(
      buildFunctionSignature({ name: 'rotate', params: [{ name: 'grid', type: 'int[][]' }], returns: 'void', outputParam: 'grid' }),
      buildDesignSignature({
        className: 'MinStack',
        init: { params: [] },
        methods: [
          { name: 'push', params: [{ name: 'val', type: 'int' }], returns: 'void' },
          { name: 'top', params: [], returns: 'int' },
          { name: 'snapshot', params: [], returns: 'string[][]' },
          { name: 'findPath', params: [{ name: 'root', type: 'TreeNode' }], returns: 'ListNode' },
        ],
      }),
    );
    for (const sig of sigs) {
      const input: TestInput =
        sig.kind === 'design'
          ? { ops: ['MinStack'], args: [[]] }
          : Object.fromEntries(sig.params.map((p) => [p.name, sampleValues(p.type)[0]!]));
      const r = await executeSolution({
        sig,
        lang,
        code: starterCode(sig, lang),
        inputs: [input],
        timeLimitMs: 10_000,
        memoryLimitMb: 512,
        toolchains,
        cacheDir: CACHE_DIR,
        bbRun: BB_RUN,
      });
      if (r.kind === 'compile_error' || r.kind === 'internal_error') {
        throw new Error(`starter for ${stringifyJson(sig)} does not compile:\n${r.compileOutput ?? r.message}`);
      }
    }
  });
});
