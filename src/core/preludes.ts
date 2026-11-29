/**
 * Names that user code may use without declaring them (like on common judge sites),
 * shared by the test harnesses and the language servers so that the editor and the
 * judge always agree.
 */

// ---------------------------------------------------------------------------
// Python
// ---------------------------------------------------------------------------

export const PYTHON_MODULES = ['collections', 'heapq', 'bisect', 'math', 'itertools', 'functools', 'string', 're', 'random', 'operator'];

export const PYTHON_FROM_IMPORTS: [module: string, names: string[]][] = [
  ['collections', ['deque', 'defaultdict', 'Counter', 'OrderedDict']],
  ['heapq', ['heappush', 'heappop', 'heapify', 'heapreplace', 'heappushpop', 'nlargest', 'nsmallest']],
  ['bisect', ['bisect', 'bisect_left', 'bisect_right', 'insort', 'insort_left', 'insort_right']],
  ['functools', ['lru_cache', 'cache', 'reduce', 'cmp_to_key', 'partial']],
  [
    'itertools',
    ['accumulate', 'permutations', 'combinations', 'combinations_with_replacement', 'product', 'chain', 'groupby', 'zip_longest', 'count', 'islice'],
  ],
  ['math', ['inf', 'gcd', 'sqrt', 'ceil', 'floor', 'log', 'log2', 'comb', 'perm', 'isqrt', 'factorial']],
];

/** Executed before the user's code in the Python harness. */
export function pythonRuntimePrelude(): string {
  return [
    'from typing import *',
    `import ${PYTHON_MODULES.join(', ')}`,
    ...PYTHON_FROM_IMPORTS.map(([m, names]) => `from ${m} import ${names.join(', ')}`),
    '',
    '',
    'class ListNode:',
    '    def __init__(self, val=0, next=None):',
    '        self.val = val',
    '        self.next = next',
    '',
    '',
    'class TreeNode:',
    '    def __init__(self, val=0, left=None, right=None):',
    '        self.val = val',
    '        self.left = left',
    '        self.right = right',
    '',
  ].join('\n');
}

/**
 * The same names as a stub file for Pyright (`__builtins__.pyi` in the workspace root
 * adds them to the builtins). In stubs only `import x as x` / `from m import n as n`
 * re-export a name.
 */
export function pythonBuiltinsStub(): string {
  return [
    '# Names available in every Byte Battle solution (generated).',
    'from typing import *',
    ...PYTHON_MODULES.map((m) => `import ${m} as ${m}`),
    ...PYTHON_FROM_IMPORTS.map(([m, names]) => `from ${m} import ${names.map((n) => `${n} as ${n}`).join(', ')}`),
    '',
    'class ListNode:',
    '    val: int',
    '    next: Optional[ListNode]',
    '    def __init__(self, val: int = 0, next: Optional[ListNode] = None) -> None: ...',
    '',
    'class TreeNode:',
    '    val: int',
    '    left: Optional[TreeNode]',
    '    right: Optional[TreeNode]',
    '    def __init__(self, val: int = 0, left: Optional[TreeNode] = None, right: Optional[TreeNode] = None) -> None: ...',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Rust
// ---------------------------------------------------------------------------

/** Items in scope for every Rust solution (the harness puts them before the solution). */
export const RUST_DEFINITIONS = String.raw`use std::cell::*;
use std::cmp::*;
use std::collections::*;
use std::rc::*;

pub struct Solution;

#[derive(PartialEq, Eq, Clone, Debug)]
pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    #[inline]
    pub fn new(val: i32) -> Self {
        ListNode { next: None, val }
    }
}

#[derive(Debug, PartialEq, Eq)]
pub struct TreeNode {
    pub val: i32,
    pub left: Option<Rc<RefCell<TreeNode>>>,
    pub right: Option<Rc<RefCell<TreeNode>>>,
}

impl TreeNode {
    #[inline]
    pub fn new(val: i32) -> Self {
        TreeNode { val, left: None, right: None }
    }
}
`;

// ---------------------------------------------------------------------------
// C
// ---------------------------------------------------------------------------

/** Headers and types available to every C solution. */
export const C_DEFINITIONS = String.raw`#include <assert.h>
#include <ctype.h>
#include <float.h>
#include <limits.h>
#include <math.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

struct ListNode {
    int val;
    struct ListNode *next;
};

struct TreeNode {
    int val;
    struct TreeNode *left;
    struct TreeNode *right;
};
`;
