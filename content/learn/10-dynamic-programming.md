---
title: Dynamic Programming
topic: dynamic-programming
summary: Define what one entry of a table means, find how it follows from smaller entries, and fill the table in order.
problems: broken-stairs, quiet-heist, best-stretch, fewest-coins, grid-paths, common-thread, edit-cost, longest-rising-subsequence
---
Dynamic programming solves a problem by combining the answers of **overlapping subproblems** – each one computed only once. It is recursion with a memory, written as a table.

## Four questions

1. **State:** what does `dp[i]` (or `dp[i][j]`) mean, in words? *"The fewest coins that make amount i."*
2. **Transition:** how does it follow from smaller states? *"dp[i] = 1 + min(dp[i - c]) over all coins c."*
3. **Base cases:** the states you know directly. *"dp[0] = 0."*
4. **Order:** fill the table so that every state's inputs are ready. *"i from 1 upwards."*

## One dimension

```python
# the best sum of houses 0..i without two neighbours
take, skip = 0, 0
for x in houses:
    take, skip = skip + x, max(take, skip)
return max(take, skip)
```

When `dp[i]` only needs the last one or two entries, keep just those – O(1) space.

## Two sequences

For two strings `a` and `b`, `dp[i][j]` usually describes the prefixes `a[:i]` and `b[:j]`:

- longest common subsequence: equal last characters extend the diagonal, otherwise take the better of dropping one character;
- edit distance: the cheapest of insert (`dp[i][j-1]`), delete (`dp[i-1][j]`) and replace (`dp[i-1][j-1]`).

## Grids

Paths that only go right and down: `dp[r][c] = dp[r-1][c] + dp[r][c-1]`, with blocked cells at 0.

## Top-down or bottom-up?

Memoised recursion (`functools.cache`) is quick to write; a loop avoids deep recursion and is easier to shrink to less memory. Both have the same complexity.

## Complexity

Number of states × work per transition – for example **O(n · m)** for two strings of lengths n and m.
