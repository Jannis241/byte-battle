/**
 * Verdicts, error messages, limits and stdout capture – per language.
 */

import { describe, expect, it } from 'vitest';
import type { Json } from '../src/core/json';
import { LANGS, type Lang } from '../src/core/lang';
import { type JudgeCase, type RunResult, runSolution } from '../src/core/runner';
import { buildFunctionSignature, type Signature } from '../src/core/signature';
import { BB_RUN, CACHE_DIR, requireAllToolchains, toolchains } from './helpers';

requireAllToolchains();

const ADD = buildFunctionSignature({
  name: 'add',
  params: [{ name: 'a', type: 'int' }, { name: 'b', type: 'int' }],
  returns: 'int',
});
const LENGTH = buildFunctionSignature({ name: 'length', params: [{ name: 'head', type: 'ListNode' }], returns: 'int' });
const MAKE = buildFunctionSignature({ name: 'make', params: [{ name: 'n', type: 'int' }], returns: 'int[]' });

function judgeRun(sig: Signature, lang: Lang, code: string, cases: JudgeCase[], timeLimitMs = 3000, memoryLimitMb = 256): Promise<RunResult> {
  return runSolution({
    sig,
    lang,
    code,
    cases,
    compare: { mode: 'exact' },
    timeLimitMs,
    memoryLimitMb,
    toolchains,
    cacheDir: CACHE_DIR,
    bbRun: BB_RUN,
  });
}

const addCases = (pairs: [number, number][]): JudgeCase[] => pairs.map(([a, b]) => ({ input: { a, b }, expected: a + b }));

type Snippets = Record<Lang, string>;

const AC: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        return a + b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a + b\n    }\n}\n',
  c: 'int add(int a, int b) {\n    return a + b;\n}\n',
};
const WA: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        return a - b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a - b\n    }\n}\n',
  c: 'int add(int a, int b) {\n    return a - b;\n}\n',
};
const CE: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int\n        return a + b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a +\n    }\n}\n',
  c: 'int add(int a, int b) {\n    return a + ;\n}\n',
};
const RE: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        return a // b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        let v: Vec<i32> = Vec::new();\n        v[a as usize] + b\n    }\n}\n',
  c: 'int add(int a, int b) {\n    int * volatile p = NULL;\n    return *p + a + b;\n}\n',
};
const TLE: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        while True:\n            pass\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        let mut x: u64 = 0;\n        loop {\n            x = std::hint::black_box(x.wrapping_add(1));\n        }\n    }\n}\n',
  c: 'int add(int a, int b) {\n    volatile int x = 0;\n    while (1) x++;\n}\n',
};
const MLE: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        data = b"x" * (600 * 1024 * 1024)\n        return a + b + len(data)\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        let v = vec![1u8; 600 << 20];\n        std::hint::black_box(&v);\n        a + b\n    }\n}\n',
  c: 'char *keep;\nint add(int a, int b) {\n    keep = malloc(600 << 20);\n    memset(keep, 1, 600 << 20);\n    return a + b + keep[a] - 1;\n}\n',
};
const PRINT: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        print("a is", a)\n        return a + b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        println!("a is {}", a);\n        a + b\n    }\n}\n',
  c: 'int add(int a, int b) {\n    printf("a is %d\\n", a);\n    return a + b;\n}\n',
};
const FAIL_SECOND: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        print("before")\n        if a == 2:\n            raise ValueError("boom")\n        return a + b\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        println!("before");\n        if a == 2 {\n            panic!("boom");\n        }\n        a + b\n    }\n}\n',
  c: 'int add(int a, int b) {\n    printf("before\\n");\n    if (a == 2) { fflush(stdout); abort(); }\n    return a + b;\n}\n',
};
const OLE: Snippets = {
  python: 'class Solution:\n    def add(self, a: int, b: int) -> int:\n        while True:\n            print("x" * 1000)\n',
  rust: 'impl Solution {\n    pub fn add(a: i32, b: i32) -> i32 {\n        loop {\n            println!("{}", "x".repeat(1000));\n        }\n    }\n}\n',
  c: 'int add(int a, int b) {\n    for (;;) printf("%0999d\\n", 0);\n}\n',
};
const DEEP: Snippets = {
  python: 'class Solution:\n    def length(self, head: Optional[ListNode]) -> int:\n        return 0 if head is None else 1 + self.length(head.next)\n',
  rust: 'impl Solution {\n    pub fn length(head: Option<Box<ListNode>>) -> i32 {\n        fn go(n: &Option<Box<ListNode>>) -> i32 {\n            match n { None => 0, Some(b) => 1 + go(&b.next) }\n        }\n        go(&head)\n    }\n}\n',
  c: 'int length(struct ListNode* head) {\n    return head ? 1 + length(head->next) : 0;\n}\n',
};
const INFINITE_RECURSION: Snippets = {
  python: 'class Solution:\n    def length(self, head: Optional[ListNode]) -> int:\n        return 1 + self.length(head)\n',
  rust: 'impl Solution {\n    pub fn length(head: Option<Box<ListNode>>) -> i32 {\n        fn go(n: &Option<Box<ListNode>>, d: u64) -> i32 {\n            1 + go(n, std::hint::black_box(d + 1))\n        }\n        go(&head, 0)\n    }\n}\n',
  c: 'int go(struct ListNode* h, long d) {\n    volatile char pad[64];\n    pad[0] = (char)d;\n    return go(h, d + 1) + pad[0];\n}\nint length(struct ListNode* head) {\n    return go(head, 0);\n}\n',
};
const NULL_ARRAY: Snippets = {
  python: 'class Solution:\n    def make(self, n: int) -> List[int]:\n        return list(range(n))\n',
  rust: 'impl Solution {\n    pub fn make(n: i32) -> Vec<i32> {\n        (0..n).collect()\n    }\n}\n',
  c: 'int* make(int n, int* returnSize) {\n    *returnSize = n;\n    return NULL;\n}\n',
};

describe.each(LANGS)('verdicts (%s)', (lang) => {
  it('accepted, with runtime and memory', async () => {
    const r = await judgeRun(ADD, lang, AC[lang], addCases([[1, 2], [-5, 5], [100, 23]]));
    expect(r.verdict).toBe('accepted');
    expect(r.passed).toBe(3);
    expect(r.runtimeMs).toBeGreaterThanOrEqual(0);
    expect(r.memoryKb).toBeGreaterThan(0);
  });

  it('wrong answer points at the first failing case', async () => {
    const r = await judgeRun(ADD, lang, WA[lang], addCases([[1, 0], [1, 2], [3, 4]]));
    expect(r.verdict).toBe('wrong_answer');
    expect(r.failedIndex).toBe(1);
    expect(r.passed).toBe(1);
    expect(r.cases[1]!.output).toBe(-1);
    expect(r.cases[1]!.expected).toBe(3);
  });

  it('compile error with a useful message', async () => {
    const r = await judgeRun(ADD, lang, CE[lang], addCases([[1, 2]]));
    expect(r.verdict).toBe('compile_error');
    const expectations: Record<Lang, RegExp> = {
      python: /SyntaxError[\s\S]*Line 2/,
      rust: /error: expected expression[\s\S]*--> solution\.rs:4:5/,
      c: /solution\.c:2:\d+: error/,
    };
    expect(r.compileOutput).toMatch(expectations[lang]);
    expect(r.compileOutput).not.toContain(CACHE_DIR);
  });

  it('runtime error with a useful message', async () => {
    const r = await judgeRun(ADD, lang, RE[lang], addCases([[1, 0]]));
    expect(r.verdict).toBe('runtime_error');
    expect(r.failedIndex).toBe(0);
    const expectations: Record<Lang, RegExp> = {
      python: /ZeroDivisionError[\s\S]*Line 3 in add[\s\S]*return a \/\/ b/,
      rust: /panicked at solution\.rs:4:\d+[\s\S]*index out of bounds/,
      c: /Segmentation fault|Bus error/,
    };
    expect(r.message).toMatch(expectations[lang]);
  });

  it('time limit exceeded', async () => {
    const r = await judgeRun(ADD, lang, TLE[lang], addCases([[1, 2]]), 500);
    expect(r.verdict).toBe('time_limit_exceeded');
    expect(r.wallMs).toBeGreaterThanOrEqual(500);
    expect(r.wallMs).toBeLessThan(2500);
  });

  it('memory limit exceeded', async () => {
    const r = await judgeRun(ADD, lang, MLE[lang], addCases([[1, 2]]), 5000, 128);
    expect(r.verdict).toBe('memory_limit_exceeded');
  });

  it('output limit exceeded', async () => {
    const r = await judgeRun(ADD, lang, OLE[lang], addCases([[1, 2]]), 5000);
    expect(r.verdict).toBe('output_limit_exceeded');
  });

  it('captures stdout separately for each case', async () => {
    const r = await judgeRun(ADD, lang, PRINT[lang], addCases([[1, 2], [7, 1]]));
    expect(r.verdict).toBe('accepted');
    expect(r.cases.map((c) => c.stdout)).toEqual(['a is 1\n', 'a is 7\n']);
  });

  it('a crash in the second case keeps the first result and its stdout', async () => {
    const r = await judgeRun(ADD, lang, FAIL_SECOND[lang], addCases([[1, 1], [2, 2], [3, 3]]));
    expect(r.verdict).toBe('runtime_error');
    expect(r.failedIndex).toBe(1);
    expect(r.cases[0]!.status).toBe('passed');
    expect(r.cases[1]!.status).toBe('error');
    expect(r.cases[2]!.status).toBe('not_run');
    expect(r.cases[1]!.stdout).toBe('before\n');
    if (lang === 'python') expect(r.message).toMatch(/ValueError: boom/);
    if (lang === 'rust') expect(r.message).toMatch(/boom/);
    if (lang === 'c') expect(r.message).toMatch(/Aborted/);
  });

  it('deep recursion (100 000 levels) works', async () => {
    const list: Json = Array.from({ length: 100_000 }, (_, i) => i % 1000);
    const r = await judgeRun(LENGTH, lang, DEEP[lang], [{ input: { head: list }, expected: 100_000 }], 10_000, 1024);
    expect(r.message ?? '').toBe('');
    expect(r.verdict).toBe('accepted');
  });

  it('infinite recursion is a runtime error, not a hang', async () => {
    const r = await judgeRun(LENGTH, lang, INFINITE_RECURSION[lang], [{ input: { head: [1] }, expected: 1 }], 20_000, 2048);
    expect(r.verdict).toBe('runtime_error');
    if (lang === 'python') expect(r.message).toMatch(/RecursionError/);
    if (lang === 'rust') expect(r.message).toMatch(/overflowed its stack/);
  });

  it('reports a NULL array with a positive size (C) / accepts valid arrays', async () => {
    const r = await judgeRun(MAKE, lang, NULL_ARRAY[lang], [{ input: { n: 3 }, expected: [0, 1, 2] }]);
    if (lang === 'c') {
      expect(r.verdict).toBe('runtime_error');
      expect(r.message).toMatch(/returned NULL but \*returnSize is greater than 0/);
    } else {
      expect(r.verdict).toBe('accepted');
    }
  });
});

describe('rust specifics', () => {
  it('integer overflow panics instead of wrapping silently', async () => {
    const r = await judgeRun(ADD, 'rust', AC.rust, addCases([[2147483647, 1]]));
    expect(r.verdict).toBe('runtime_error');
    expect(r.message).toMatch(/attempt to add with overflow/);
  });
});

describe('missing toolchain', () => {
  it('is an internal error with an explanation', async () => {
    const r = await runSolution({
      sig: ADD,
      lang: 'rust',
      code: AC.rust,
      cases: addCases([[1, 2]]),
      compare: { mode: 'exact' },
      timeLimitMs: 1000,
      memoryLimitMb: 256,
      toolchains: {},
      cacheDir: CACHE_DIR,
      bbRun: BB_RUN,
    });
    expect(r.verdict).toBe('internal_error');
    expect(r.message).toMatch(/No rust toolchain/);
  });
});
