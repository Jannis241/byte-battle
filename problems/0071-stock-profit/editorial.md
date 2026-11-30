## Intuition

Fix the day you sell. Then the best day to buy is simply the cheapest earlier day – so you never need to look back more than one remembered number: the minimum so far. Keeping a running "best so far" instead of re-scanning is the core of many linear-time solutions.

## Approach 1: All pairs

For every buy day `i` and later sell day `j`, compute `prices[j] − prices[i]`.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: One pass with the minimum so far

Keep `low` (the cheapest price seen so far) and `best` (the best profit so far). For each price:

1. `best = max(best, price − low)` – selling today after buying at the cheapest earlier day;
2. `low = min(low, price)`.

You can also see it as a window `[buy, sell]` that jumps its left end to any new minimum.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Taking `max(prices) − min(prices)`: the minimum might come **after** the maximum.
- Returning a negative number when prices only fall – not trading is allowed.
