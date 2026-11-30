## Intuition

This problem combines two earlier ideas:

- from **Combination Target**: build combinations in sorted order with a start index – here with `i + 1`, because each element is used at most once;
- from **Subsets with Repeats**: skip equal siblings, so that equal values at the same level of the search are tried only once.

Sorting also gives the pruning for free: once a candidate exceeds the remaining target, so do all later ones.

## Approach 1: Value counts and a table of combinations

Count how often every value occurs. Process the distinct values one by one; for each value `v` with count `m`, extend every combination for sum `t − j·v` by `j` copies of `v` (`0 <= j <= m`). Each combination arises exactly once.

**Complexity**

- Time and space: proportional to the number of partial combinations up to `target`.

## Approach 2: Sorted backtracking with sibling skipping

```
candidates.sort()
def build(start, remaining, path):
    if remaining == 0:
        answer.append(path[:]); return
    for i in range(start, len(candidates)):
        if i > start and candidates[i] == candidates[i - 1]:
            continue                       # same value already tried here
        if candidates[i] > remaining:
            break                          # sorted: the rest is too large
        path.append(candidates[i])
        build(i + 1, remaining - candidates[i], path)
        path.pop()
```

**Complexity**

- Time: `O(n · 2ⁿ)` in the worst case, far less in practice because of the small target and the pruning.
- Space: `O(n)` besides the answer.

## Common mistakes

- Deduplicating with a set at the end – correct, but the search may explore exponentially many duplicate branches first (for 100 ones).
- Skipping with `i > 0` instead of `i > start`, which forbids using two equal values together.
