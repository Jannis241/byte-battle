A worker has to process `n` piles of boxes; pile `i` has `piles[i]` boxes. The worker picks a fixed **pace** `k` (boxes per hour). Every hour they take one pile and process up to `k` boxes from it; if the pile has fewer than `k` boxes left, they finish it and rest for the rest of that hour.

Return the smallest integer pace `k` that finishes all piles within `hours` hours.

**Constraints:**

- `1 <= n <= 10⁴`
- `n <= hours <= 10⁹`
- `1 <= piles[i] <= 10⁹`
