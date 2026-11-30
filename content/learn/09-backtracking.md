---
title: Backtracking
topic: backtracking
summary: Build a solution step by step, undo the last choice and try the next one – with pruning to skip dead ends early.
problems: all-subsets, all-orderings, queen-placements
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

## Pruning

The search tree is exponential, so the speed comes from cutting branches early. For queens, keep three sets – used columns, used diagonals (`row - col`) and anti-diagonals (`row + col`) – so checking a square is O(1) and an attacked square is never explored.

## Output size

When the task is to list all subsets or orderings, the output itself has exponential size. No algorithm can be faster than writing it – the goal is to spend O(1) work per produced element, not to beat 2ⁿ.

## Pitfalls

- Appending `path` instead of a copy stores the same list many times.
- Forgetting to undo leaves state from one branch in the next.

## Complexity

Proportional to the number of nodes in the search tree: **O(2ⁿ · n)** for subsets, **O(n! · n)** for orderings; pruning lowers the real number a lot.
