import { stringifyJson } from '../json';
import type { DesignSignature, FunctionSignature, Param, Signature } from '../signature';
import { type TypeExpr, usesType } from '../types';

export function pyType(t: TypeExpr): string {
  switch (t.kind) {
    case 'scalar':
      return { int: 'int', long: 'int', double: 'float', bool: 'bool', char: 'str', string: 'str' }[t.name];
    case 'array':
      return `List[${pyType(t.elem)}]`;
    case 'list':
      return 'Optional[ListNode]';
    case 'tree':
      return 'Optional[TreeNode]';
    case 'void':
      return 'None';
  }
}

function sigUses(sig: Signature, kind: 'list' | 'tree'): boolean {
  const types: TypeExpr[] =
    sig.kind === 'function'
      ? [...sig.params.map((p) => p.type), sig.returns]
      : [...sig.init.params.map((p) => p.type), ...sig.methods.flatMap((m) => [...m.params.map((p) => p.type), m.returns])];
  return types.some((t) => usesType(t, kind));
}

const LIST_COMMENT = `# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
`;

const TREE_COMMENT = `# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right
`;

function paramList(params: Param[]): string {
  return ['self', ...params.map((p) => `${p.name}: ${pyType(p.type)}`)].join(', ');
}

function functionStarter(sig: FunctionSignature): string {
  const ret = sig.outputParam !== undefined ? 'None' : pyType(sig.returns);
  const body =
    sig.outputParam !== undefined
      ? `        """\n        Do not return anything, modify ${sig.outputParam} in-place instead.\n        """\n`
      : '        pass\n';
  return `class Solution:\n    def ${sig.name}(${paramList(sig.params)}) -> ${ret}:\n${body}`;
}

function designStarter(sig: DesignSignature): string {
  let s = `class ${sig.className}:\n\n`;
  s += `    def __init__(${paramList(sig.init.params)}):\n        pass\n`;
  for (const m of sig.methods) {
    s += `\n    def ${m.name}(${paramList(m.params)}) -> ${pyType(m.returns)}:\n        pass\n`;
  }
  s += `\n\n# Your ${sig.className} object will be instantiated and called as such:\n`;
  s += `# obj = ${sig.className}(${sig.init.params.map((p) => p.name).join(', ')})\n`;
  sig.methods.forEach((m, i) => {
    const call = `obj.${m.name}(${m.params.map((p) => p.name).join(', ')})`;
    s += m.returns.kind === 'void' ? `# ${call}\n` : `# param_${i + 1} = ${call}\n`;
  });
  return s;
}

export function pythonStarter(sig: Signature): string {
  let head = '';
  if (sigUses(sig, 'list')) head += LIST_COMMENT;
  if (sigUses(sig, 'tree')) head += TREE_COMMENT;
  const body = sig.kind === 'function' ? functionStarter(sig) : designStarter(sig);
  return head + body;
}

/** Recursion limit for user code; the solution thread gets a stack large enough for it. */
export const PYTHON_RECURSION_LIMIT = 500_000;
export const PYTHON_THREAD_STACK_MB = 512;

const HARNESS = String.raw`# Byte Battle test harness for Python. Generated - do not edit.
import json
import linecache
import os
import sys
import threading
import time
import traceback

_SIG = json.loads(r'''__SIG__''')

_PRELUDE = r'''
from typing import *
import collections, heapq, bisect, math, itertools, functools, string, re, random, operator
from collections import deque, defaultdict, Counter, OrderedDict
from heapq import heappush, heappop, heapify, heapreplace, heappushpop, nlargest, nsmallest
from bisect import bisect, bisect_left, bisect_right, insort, insort_left, insort_right
from functools import lru_cache, cache, reduce, cmp_to_key, partial
from itertools import accumulate, permutations, combinations, combinations_with_replacement, product, chain, groupby, zip_longest, count, islice
from math import inf, gcd, sqrt, ceil, floor, log, log2, comb, perm, isqrt, factorial


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
'''

_NODE_LIMIT = 2000000
_EXIT = [0]


class _UserError(Exception):
    pass


def _to_py(t, v, ns):
    k = t['kind']
    if k == 'scalar':
        return float(v) if t['name'] == 'double' else v
    if k == 'array':
        e = t['elem']
        if e['kind'] == 'scalar' and e['name'] != 'double':
            return v
        return [_to_py(e, x, ns) for x in v]
    if k == 'list':
        node = ns['ListNode']
        head = None
        for x in reversed(v):
            head = node(x, head)
        return head
    if k == 'tree':
        if not v:
            return None
        node = ns['TreeNode']
        nodes = [None if x is None else node(x) for x in v]
        queue = [nodes[0]]
        qi = 0
        i = 1
        n = len(nodes)
        while i < n and qi < len(queue):
            p = queue[qi]
            qi += 1
            p.left = nodes[i]
            if nodes[i] is not None:
                queue.append(nodes[i])
            i += 1
            if i < n:
                p.right = nodes[i]
                if nodes[i] is not None:
                    queue.append(nodes[i])
                i += 1
        return nodes[0]
    raise ValueError('unsupported type ' + k)


def _to_json(t, v):
    k = t['kind']
    if k == 'void':
        return None
    if k == 'scalar':
        if t['name'] == 'double' and isinstance(v, float) and (v != v or v in (float('inf'), float('-inf'))):
            return repr(v)
        return v
    if k == 'array':
        if v is None or isinstance(v, (str, bytes, dict)):
            return v
        try:
            items = list(v)
        except TypeError:
            return v
        e = t['elem']
        if e['kind'] == 'scalar' and e['name'] != 'double':
            return items
        return [_to_json(e, x) for x in items]
    if k == 'list':
        out = []
        cur = v
        while cur is not None:
            if len(out) >= _NODE_LIMIT:
                raise _UserError('The returned linked list contains a cycle (or more than 2,000,000 nodes).')
            out.append(cur.val)
            cur = cur.next
        return out
    if k == 'tree':
        out = []
        queue = [v]
        i = 0
        seen = 0
        while i < len(queue):
            node = queue[i]
            i += 1
            if node is None:
                out.append(None)
                continue
            seen += 1
            if seen > _NODE_LIMIT:
                raise _UserError('The returned tree contains a cycle (or more than 2,000,000 nodes).')
            out.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
        while out and out[-1] is None:
            out.pop()
        return out
    raise ValueError('unsupported type ' + k)


def _dumps(v):
    return json.dumps(v, separators=(',', ':'))


def _syntax_message(e):
    msg = type(e).__name__ + ': ' + str(e.msg)
    if e.lineno is not None:
        msg += '\n  Line ' + str(e.lineno)
        if e.text:
            text = e.text.rstrip('\r\n')
            msg += '\n    ' + text
            if e.offset:
                msg += '\n    ' + ' ' * (max(e.offset, 1) - 1) + '^'
    return msg


def _error_message(e):
    if isinstance(e, _UserError):
        head = str(e)
    else:
        head = ''.join(traceback.format_exception_only(type(e), e)).strip()
    # walk_tb instead of extract_tb: a RecursionError can have 500 000 frames
    last = []
    total = 0
    for frame, lineno in traceback.walk_tb(e.__traceback__):
        if frame.f_code.co_filename == 'solution.py':
            total += 1
            last.append((frame.f_code.co_name, lineno))
            if len(last) > 8:
                last.pop(0)
    lines = [head]
    if total > len(last):
        lines.append('  ... ' + str(total - len(last)) + ' more frames')
    for name, lineno in last:
        lines.append('  Line ' + str(lineno) + ' in ' + name)
        source = linecache.getline('solution.py', lineno).strip()
        if source:
            lines.append('    ' + source)
    return '\n'.join(lines)


def _convert_args(params, args, ns):
    return [_to_py(p['type'], a, ns) for p, a in zip(params, args)]


def _run_case(ns, data):
    sig = _SIG
    if sig['kind'] == 'function':
        if 'Solution' not in ns:
            raise _UserError('class Solution is not defined.')
        params = sig['params']
        conv = _convert_args(params, data, ns)
        fn = getattr(ns['Solution'](), sig['name'])
        t0 = time.perf_counter_ns()
        res = fn(*conv)
        elapsed = time.perf_counter_ns() - t0
        out_param = sig.get('outputParam')
        if out_param is not None:
            idx = [p['name'] for p in params].index(out_param)
            return _dumps(_to_json(params[idx]['type'], conv[idx])), elapsed
        return _dumps(_to_json(sig['returns'], res)), elapsed

    if sig['className'] not in ns:
        raise _UserError('class ' + sig['className'] + ' is not defined.')
    cls = ns[sig['className']]
    methods = {m['name']: m for m in sig['methods']}
    results = []
    elapsed = 0
    obj = None
    for i, op in enumerate(data['ops']):
        args = data['args'][i]
        if i == 0:
            conv = _convert_args(sig['init']['params'], args, ns)
            t0 = time.perf_counter_ns()
            obj = cls(*conv)
            elapsed += time.perf_counter_ns() - t0
            results.append(None)
        else:
            m = methods[op]
            conv = _convert_args(m['params'], args, ns)
            fn = getattr(obj, op)
            t0 = time.perf_counter_ns()
            r = fn(*conv)
            elapsed += time.perf_counter_ns() - t0
            results.append(_to_json(m['returns'], r))
    return _dumps(results), elapsed


def _main():
    src_path, tests_path, out_path, nonce = sys.argv[1:5]
    # Windows would turn '\n' into '\r\n' on stdout; keep output identical on every OS
    sys.stdout.reconfigure(newline='\n')
    sep = '\x1fBBSEP' + nonce + '\x1f\n'
    out = open(out_path, 'w', encoding='utf-8', newline='\n')
    try:
        with open(src_path, encoding='utf-8') as f:
            src = f.read()
        try:
            code = compile(src, 'solution.py', 'exec')
        except SyntaxError as e:
            out.write('C ' + json.dumps(_syntax_message(e)) + '\n')
            return 0
        ns = {'__name__': 'solution', '__builtins__': __builtins__}
        exec(_PRELUDE, ns)
        try:
            exec(code, ns)
        except BaseException as e:
            sys.stdout.flush()
            out.write('E ' + json.dumps(_error_message(e)) + '\n')
            return 1
        with open(tests_path, encoding='utf-8') as f:
            count = int(f.readline())
            for _ in range(count):
                data = json.loads(f.readline())
                try:
                    text, elapsed = _run_case(ns, data)
                except BaseException as e:
                    sys.stdout.flush()
                    out.write('E ' + json.dumps(_error_message(e)) + '\n')
                    return 1
                out.write(str(elapsed) + ' ' + text + '\n')
                out.flush()
                sys.stdout.write(sep)
                sys.stdout.flush()
        return 0
    finally:
        out.close()


def _thread_main():
    try:
        _EXIT[0] = _main()
    except BaseException:
        traceback.print_exc()
        _EXIT[0] = 3


if __name__ == '__main__':
    # Largest thread stack the platform accepts (CPython on Windows: less than 256 MB).
    stack_mb = 0
    for mb in (__STACK__, 255, 128, 64):
        try:
            threading.stack_size(mb * 1024 * 1024)
            stack_mb = mb
            break
        except (ValueError, RuntimeError):
            pass
    recursion = __RECURSION__
    if stack_mb < __STACK__ and sys.version_info < (3, 11):
        # Before 3.11 every Python call also uses C stack: scale the limit down (with
        # a safety margin) so deep recursion ends in RecursionError, not a crash.
        recursion = max(1000, recursion * stack_mb // __STACK__ * 4 // 5)
    sys.setrecursionlimit(recursion)
    worker = threading.Thread(target=_thread_main)
    worker.start()
    worker.join()
    sys.stdout.flush()
    sys.stderr.flush()
    os._exit(_EXIT[0])
`;

export function pythonHarness(sig: Signature): string {
  const sigJson = stringifyJson(sig);
  if (sigJson.includes("'''")) throw new Error('signature JSON must not contain triple quotes');
  return HARNESS.replaceAll('__SIG__', () => sigJson)
    .replaceAll('__RECURSION__', () => String(PYTHON_RECURSION_LIMIT))
    .replaceAll('__STACK__', () => String(PYTHON_THREAD_STACK_MB));
}
