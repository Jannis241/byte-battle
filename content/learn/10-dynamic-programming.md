---
title: Dynamic Programming
topic: dynamic-programming
summary: Define what one entry of a table means, find how it follows from smaller entries, and fill the table in order.
problems: broken-stairs, stair-costs, quiet-heist, circular-heist, decode-ways, word-break, max-product-run, equal-halves, fewest-coins, longest-palindrome, palindrome-count, longest-rising-subsequence, grid-paths, common-thread, cooldown-trading, coin-ways, target-signs, interleave-check, edit-cost, climb-matrix, distinct-subseq, pop-balloons, pattern-match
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

## Finding the recurrence: look at the last step

Most 1-D recurrences come from asking **how the solution ends**:

- Stair Costs: the top is reached from the last or the second-to-last step.
- Decode Ways: the last letter uses one digit or two – add the counts of both shorter prefixes, if those codes are valid.
- Word Break: the last word is `s[j:i]` for some `j` – `ok[i]` is true if any such `j` has `ok[j]` and a dictionary word in between.

## Shaping the state

- **Split into cases** when a constraint couples the ends: in Circular Heist the first and last house exclude each other, so solve the line without the first house and the line without the last.
- **Carry extra information** when one number per position is not enough: Max Product Run keeps the largest *and* smallest product ending here, because a negative factor swaps them.
- **Knapsack direction:** for "each item at most once" (Equal Halves) update the sums table from high to low; for "unlimited items" (Fewest Coins) from low to high.

## Palindromes

Palindromes grow from their centre: `s[i..j]` is one if `s[i] == s[j]` and `s[i+1..j−1]` is one. Either fill that table, or expand from each of the `2n − 1` centres while the ends match (Longest Palindrome Inside, Palindrome Count, Palindrome Splits).

## Two sequences

For two strings `a` and `b`, `dp[i][j]` usually describes the prefixes `a[:i]` and `b[:j]`:

- longest common subsequence: equal last characters extend the diagonal, otherwise take the better of dropping one character;
- edit distance: the cheapest of insert (`dp[i][j-1]`), delete (`dp[i-1][j]`) and replace (`dp[i-1][j-1]`).

More two-sequence problems follow the same pattern – only the question about the last characters changes:

- **Interleaved Strings:** the last letter of the mixed string came from `a` or from `b` – the state `(i, j)` says how much of each is used.
- **Hidden Copies:** the last letter of `s` is used for the last letter of `t`, or not used at all – and since the two cases never overlap, their counts add up.
- **Pattern Match:** a unit `x*` matches nothing (skip it in the pattern) or one more letter (stay on it).

## Grids

Paths that only go right and down: `dp[r][c] = dp[r-1][c] + dp[r][c-1]`, with blocked cells at 0.

When moves can go in **all four** directions, there is no row-by-row order any more. A DP still works if the dependencies have no cycles: in Longest Climb every step goes to a larger value, so "the longest climb from here" can be memoized. The grid is a hidden **DAG**, and memoized DFS (or Kahn's algorithm) processes it in a valid order.

## Counting instead of optimizing

Replace `min`/`max` by `+` and the same tables count solutions – but be careful what counts as "different":

- **Combinations vs. orders:** in Coin Combinations, looping over coin values **outside** and amounts inside counts each multiset of coins once; the other loop order counts sequences (like the staircase problems).
- **Transform first:** in Signs to Target, the plus-numbers must sum to `(total + target) / 2`, which turns signs into a subset count.
- **Overflow:** counts grow fast. Intermediate entries may overflow 32 bits even when the final answer fits – use 64-bit or wrapping arithmetic in Rust and C.

## States as situations

Sometimes the state is not a position but a **situation** you can be in. In Trading with Cooldown each day ends in one of three situations – holding a share, just sold, resting – and the rules say which situation can follow which. Draw the little state machine first; the recurrences are its arrows.

## Intervals: think about the last action

For problems on a range `[l, r]` that is split by some choice (Balloon Popping), try every split point `k` and combine `best(l, k)` and `best(k, r)`, filling ranges by increasing length – **O(n³)**. The key is choosing the split so that the two sides are independent. For Balloon Popping that means the balloon popped **last**, not first: it stays in place while everything else in the range disappears.

## Top-down or bottom-up?

Memoised recursion (`functools.cache`) is quick to write; a loop avoids deep recursion and is easier to shrink to less memory. Both have the same complexity.

## Complexity

Number of states × work per transition – for example **O(n · m)** for two strings of lengths n and m.
