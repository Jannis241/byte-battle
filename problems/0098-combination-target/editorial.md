## Intuition

Backtracking explores a tree of choices. The challenge here is to make every combination appear in **exactly one** branch: without care, `2 + 3` and `3 + 2` show up as two leaves. The fix is to choose candidates in **non-decreasing index order** – after picking `candidates[i]`, the next pick comes from index `i` (reuse allowed) or later. Then every combination has exactly one sorted spelling, and only that spelling is generated.

## Approach 1: Unbounded knapsack with lists

`ways[t]` = list of combinations with sum `t`. Process the candidates one by one; for each candidate `c` and every `t` from `c` up to `target`, append `c` to every combination in `ways[t − c]`. Processing candidate by candidate keeps each combination unique.

**Complexity**

- Time and space: proportional to the number of partial combinations – fine here, but it stores all of them.

## Approach 2: Backtracking with a start index

```
candidates.sort()
def build(start, remaining, path):
    if remaining == 0:
        answer.append(path[:]); return
    for i in range(start, len(candidates)):
        if candidates[i] > remaining: break      # sorted: the rest is too large
        path.append(candidates[i])
        build(i, remaining - candidates[i], path)  # i, not i + 1: reuse allowed
        path.pop()
```

**Complexity**

- Time: exponential in `target` (each level subtracts at least 2), roughly `O(2ᵗ)` for the search tree, plus copying the answers.
- Space: `O(t)` for the recursion and the path.

## Common mistakes

- Starting the loop at 0 in every call – duplicates like `[2,3]` and `[3,2]`.
- Recursing with `i + 1` – then each candidate could be used only once (that is the next problem).
- Appending `path` itself instead of a copy: later changes overwrite stored answers.
