## Intuition

You are not searching *in* an array here – you are searching for an **answer**. The key is that the question "is pace `k` fast enough?" is monotone: false for all small paces, true from some pace on. Whenever a problem asks for the smallest (or largest) value that satisfies a monotone condition, binary search over the answer is the tool.

## Approach 1: Try every pace

Check paces `1, 2, 3, …` and return the first one that is fast enough. Each check costs `O(n)`, and the answer can be as large as `max(piles)`.

**Complexity**

- Time: `O(n · max(piles))`
- Space: `O(1)`

## Approach 2: Binary search over the pace

- Pace `max(piles)` always works (one pile per hour, and `hours >= n`), pace `1` is the slowest possible.
- `fast_enough(k)`: the sum of `ceil(piles[i] / k)` is at most `hours`.
- Binary-search the smallest `k` in `[1, max(piles)]` with `fast_enough(k)`, using the "first yes" template (`hi = mid` on yes, `lo = mid + 1` on no).

**Complexity**

- Time: `O(n · log(max(piles)))` – about 30 checks of 10⁴ piles.
- Space: `O(1)`

## Common mistakes

- Computing the hours with floating-point division; `(pile + k − 1) / k` stays in integers.
- The total number of hours can exceed 32 bits (10⁴ piles of 10⁹ boxes at pace 1) – sum in 64 bits.
- Searching up to `hours` or `sum(piles)` instead of `max(piles)` works but wastes steps.
