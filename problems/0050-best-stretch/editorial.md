## Intuition

Consider the best stretch that **ends at day `i`**. It either starts fresh at day `i`, or it extends the best stretch ending at day `i − 1`. Extending only pays off if that earlier total is positive. So `cur = max(gains[i], cur + gains[i])`, and the answer is the largest `cur` seen (Kadane's algorithm).

## Approach 1: Every start, every end

For each start day, extend the stretch day by day with a running sum and keep the best total.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Best stretch ending here (Kadane's algorithm)

Let `cur` be the best total of a stretch that **ends** at the current day. For the next day there are only two candidates:

- extend that stretch: `cur + gains[i]`;
- start a new one at day `i`: `gains[i]`.

So `cur = max(gains[i], cur + gains[i])` – a stretch with a negative total so far is never worth extending. The answer is the largest `cur` seen on the way. Start with the first day so that all-negative inputs return the least negative day, not `0`.

The sum of 10⁵ days of at most 10⁴ is at most 10⁹, which fits into 32 bits.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Approach 3: Prefix sums

With prefix sums `p`, a stretch `l..r` totals `p[r + 1] − p[l]`. For each `r`, the best start is the **smallest** prefix sum before it. Keeping the running minimum gives the same `O(n)` result – Kadane's algorithm in disguise.

## Divide and conquer

The best stretch lies in the left half, in the right half, or crosses the middle (best suffix of the left half plus best prefix of the right half). This gives `O(n log n)` – slower, but a classic exercise.

## Common mistakes

- Starting `best` at 0 – if every day is a loss, the answer is the smallest loss, not 0.
- Resetting `cur` to 0 before adding the current day, which allows an empty stretch.
- Overflow in 32 bits when gains are large.
