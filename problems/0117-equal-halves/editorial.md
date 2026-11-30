## Intuition

Two equal halves means one group sums to exactly `total / 2` – the other group is everything else. So this is **subset sum**: can some subset reach a target? The number of subsets is astronomical, but the number of different **sums** is small (at most 10 000 here). Dynamic programming over the reachable sums replaces "which subset?" by "which totals can be made?" – the classic 0/1 knapsack pattern.

## Approach 1: Try all subsets

Recursively include or exclude each number.

**Complexity**

- Time: `O(2ⁿ)`
- Space: `O(n)`

## Approach 2: Reachable sums

```
if total % 2: return False
target = total // 2
reachable = [True] + [False] * target
for x in nums:
    for t in range(target, x - 1, -1):    # downwards: each x used once
        if reachable[t - x]:
            reachable[t] = True
return reachable[target]
```

Iterating `t` **downwards** matters: going upwards, `reachable[t − x]` might already include `x` from this same round, so `x` would be used twice (that would be the unbounded knapsack of Fewest Coins).

**Complexity**

- Time: `O(n · S)` with `S = total / 2`.
- Space: `O(S)`

## Common mistakes

- Forgetting the odd-total check.
- Updating the table upwards in one array.
