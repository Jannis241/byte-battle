## Intuition

This is a two-sequence DP like Common Thread and Edit Cost, but it **counts** instead of optimizing. Look at the last letter of `s[:i]`:

- It is **not used**: all ways to find `t[:j]` in `s[:i−1]` still work.
- It **is used** for the last letter of `t[:j]` – only possible if `s[i−1] == t[j−1]` – and the rest, `t[:j−1]`, must be found in `s[:i−1]`.

These two cases never overlap (the last letter is either used or not), so the counts add up:

`ways[i][j] = ways[i−1][j] + (ways[i−1][j−1] if s[i−1] == t[j−1] else 0)`, with `ways[i][0] = 1` (the empty string is found exactly once).

## Approach 1: Recursion

`count(i, j)` = ways to find `t[j:]` in `s[i:]`: skip `s[i]`, and if it matches `t[j]`, also use it.

**Complexity**

- Time: exponential without memoization.
- Space: `O(n + m)`

## Approach 2: One row, right to left

```
ways = [1] + [0] * len(t)
for ch in s:
    for j in range(len(t), 0, -1):   # right to left: ways[j-1] is still the old row
        if ch == t[j - 1]:
            ways[j] += ways[j - 1]
return ways[len(t)]
```

**Complexity**

- Time: `O(n · m)`
- Space: `O(m)`

## Common mistakes

- Updating `j` from left to right with one row – a single letter of `s` could then be used for two letters of `t`.
- Overflow: intermediate counts for prefixes of `t` can exceed 32 bits even when the final answer does not. Use 64-bit (or wrapping) arithmetic in C and Rust.
