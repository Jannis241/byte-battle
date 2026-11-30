## Intuition

The obvious split – "which balloon do I pop **first**?" – does not lead anywhere: after the pop, the balloons left and right of it become neighbours, so the two halves are not independent.

Turn the question around: which balloon in a range is popped **last**? Call it `k`. While everything else in the range is popped, `k` stays in place – it is a wall. The balloons to its left only ever see `k` as their right neighbour, and the balloons to its right only see `k` as their left one. The two sides really are independent now. When `k` is finally popped, its neighbours are the balloons just **outside** the range.

Pad the row with a `1` at both ends and define `best(l, r)` = the highest score for popping every balloon **strictly between** `l` and `r` (with `l` and `r` still standing). Then

`best(l, r) = max over l < k < r of best(l, k) + v[l] · v[k] · v[r] + best(k, r)`,

and `best(0, n + 1)` is the answer. This *interval DP* is the same shape as matrix-chain multiplication.

## Approach 1: Try every order

Recursively pop each remaining balloon and continue with the rest.

**Complexity**

- Time: `O(n!)`
- Space: `O(n)`

## Approach 2: Interval DP

```
v = [1] + nums + [1]
m = len(v)
best = [[0] * m for _ in range(m)]
for length in range(2, m):              # distance between l and r
    for l in range(m - length):
        r = l + length
        best[l][r] = max(best[l][k] + v[l] * v[k] * v[r] + best[k][r]
                         for k in range(l + 1, r))
return best[0][m - 1]
```

Shorter ranges are filled first, so `best[l][k]` and `best[k][r]` are ready when needed.

**Complexity**

- Time: `O(n³)`
- Space: `O(n²)`

## Common mistakes

- Splitting at the first balloon popped – the halves are not independent.
- Using the original neighbours `nums[k−1]` and `nums[k+1]`: when `k` is popped last in `(l, r)`, its neighbours are `v[l]` and `v[r]`.
