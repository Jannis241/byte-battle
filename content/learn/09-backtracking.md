---
title: Backtracking
topic: backtracking
summary: Build a solution step by step, undo the last choice and try the next one – with pruning to skip dead ends early.
problems: all-subsets, phone-letters, combination-target, all-orderings, subsets-with-repeats, combination-once, word-in-grid, palindrome-splits, queen-placements
---
Backtracking explores a tree of decisions. At every level you make one choice, recurse, and then **undo** the choice so the next one starts from the same state.

## The template

```python
def backtrack(path):
    if complete(path):
        results.append(path.copy())   # copy: path keeps changing
        return
    for choice in choices(path):
        if allowed(path, choice):
            path.append(choice)
            backtrack(path)
            path.pop()                # undo
```

- **Subsets:** for each element decide "in" or "out" – 2ⁿ leaves.
- **Orderings:** pick any unused element for the next position – n! leaves.
- **Placements:** put one queen per row in a column that no earlier queen attacks.

## Combinations: each answer exactly once

Combinations are unordered, so `[2, 3]` and `[3, 2]` must not both appear. Generate every combination in **one canonical order**: pass a `start` index and only choose candidates at `start` or later.

- Reuse allowed (Combination Target): recurse with `i`.
- Each element at most once (Single-Use Combinations): recurse with `i + 1`.
- **Repeated values** in the input (Subsets with Repeats): sort, then skip a value equal to the one just tried *at the same level* – `if i > start and nums[i] == nums[i - 1]: continue`. Deeper levels may still use the second copy, which keeps `[2, 2]`.

Deduplicating with a set at the end also gives the right answer, but the search still walks through all the duplicate branches.

## Paths on a grid

For word searches, mark the current cell as used (`board[r][c] = '#'`), explore the neighbours, then restore it. The board itself is the visited set, and restoring it is the "undo" step of the template (Word in a Grid, Word Hunt).

## Pruning

The search tree is exponential, so the speed comes from cutting branches early:

- **Sorted candidates:** once a candidate exceeds the remaining target, so does every later one – `break` instead of `continue`.
- **Cheap precomputation:** Palindrome Splits asks "is `s[i..j]` a palindrome?" over and over; a table filled once answers in O(1). Word in a Grid first checks that the board has enough of every letter.
- **Conflict sets:** for queens, keep three sets – used columns, used diagonals (`row - col`) and anti-diagonals (`row + col`) – so checking a square is O(1) and an attacked square is never explored.

## Output size

When the task is to list all subsets or orderings, the output itself has exponential size. No algorithm can be faster than writing it – the goal is to spend O(1) work per produced element, not to beat 2ⁿ.

## Pitfalls

- Appending `path` instead of a copy stores the same list many times.
- Forgetting to undo leaves state from one branch in the next.

## Complexity

Proportional to the number of nodes in the search tree: **O(2ⁿ · n)** for subsets, **O(n! · n)** for orderings; pruning lowers the real number a lot.
