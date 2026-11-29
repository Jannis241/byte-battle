Greedy does not work: for coins `[1, 4, 6]` and amount `8`, taking `6` first leads to `6 + 1 + 1` (three coins), while `4 + 4` needs only two.

## Approach 1: Breadth-first search over amounts

Think of the amounts `0 … amount` as nodes, with an edge from `a` to `a + c` for every coin `c`. A shortest path from `0` to `amount` uses the fewest coins. Breadth-first search explores amounts in order of the number of coins used, so the first time it reaches `amount` the answer is found. Every amount is visited at most once.

**Complexity**

- Time: `O(amount · k)` for `k` coins.
- Space: `O(amount)`

## Approach 2: Dynamic programming

Let `best[a]` be the fewest coins for amount `a`. The last coin of an optimal payment of `a` is some coin `c ≤ a`, and the rest must be an optimal payment of `a - c`. Hence

- `best[0] = 0`,
- `best[a] = 1 + min(best[a - c])` over all coins `c ≤ a` with a payable `a - c`.

Fill the table from `1` to `amount`. Using `amount + 1` as "infinity" keeps everything in small integers: no payment needs more than `amount` coins.

**Complexity**

- Time: `O(amount · k)`
- Space: `O(amount)`
