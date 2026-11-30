## Intuition

For each house there are two choices: rob it (then the previous house must be skipped) or skip it (then the best up to the previous house carries over). `best[i] = max(best[i−1], best[i−2] + loot[i])`. Only the last two values are needed, so two variables suffice.

## Approach 1: Try every choice

Recursively decide for each house whether to take it (then skip its neighbour) or leave it. The number of allowed choices grows like the Fibonacci numbers – exponentially.

**Complexity**

- Time: `O(φⁿ)` with φ ≈ 1.618.
- Space: `O(n)` for the recursion.

## Approach 2: Dynamic programming

Let `best[i]` be the most coins from the houses `0..i`. For house `i` there are two cases:

- it is **not** taken: `best[i − 1]`;
- it **is** taken: its neighbour `i − 1` is not, so `best[i − 2] + loot[i]`.

So `best[i] = max(best[i − 1], best[i − 2] + loot[i])`, with `best[−1] = best[−2] = 0`.

Each value depends only on the two before it, so two variables replace the whole array:

```
take, skip = 0, 0          # best with / without the previous house
for x in loot:
    take, skip = skip + x, max(take, skip)
answer = max(take, skip)
```

The total is at most `10⁴ · 10⁵ = 10⁹`, which fits into a 32-bit integer.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Taking every second house greedily – sometimes skipping two houses in a row is better.
- Not handling one or two houses correctly.
- Overwriting `best[i−1]` before using it in the update – use a simultaneous assignment.
