## Intuition

The sum of `nums[l..r]` is `prefix[r + 1] − prefix[l]`. So a range ending at `r` sums to `k` exactly when an **earlier prefix** equals `prefix[r + 1] − k`. Walk through the array, keep a hash map that counts how often each prefix sum has occurred, and add the count of `current − k` at every step.

## Approach 1: Sum every range

For every start `l`, extend the range to the right and keep a running sum; count the ends where it equals `k`.

**Complexity**

- Time: `O(n²)` – 5 · 10⁹ ranges for 10⁵ elements.
- Space: `O(1)`

A sliding window does **not** work here: with negative numbers a longer range can have a smaller sum, so there is no rule for when to shrink the window.

## Approach 2: Prefix sums and a hash map

Let `p[0] = 0` and `p[i + 1] = nums[0] + … + nums[i]`. The range `l..r` sums to

`p[r + 1] − p[l]`,

so it sums to `k` exactly when `p[l] = p[r + 1] − k`. For each end `r`, the number of good ranges ending at `r` is therefore the number of **earlier** prefix sums equal to `p[r + 1] − k`.

Walk from left to right with a running prefix sum and a hash map `count` from prefix sum to how often it occurred so far (starting with `count[0] = 1` for the empty prefix):

1. add `nums[r]` to the running sum `p`;
2. add `count[p − k]` to the answer;
3. increment `count[p]`.

The order of steps 2 and 3 matters: looking up before inserting makes sure ranges are never empty when `k = 0`.

With all zeros and `k = 0` every one of the `n(n + 1)/2 ≈ 5 · 10⁹` ranges counts, so the answer needs 64 bits.

C has no hash map; a small open-addressing table keyed by the prefix sum does the job.

**Complexity**

- Time: `O(n)` on average.
- Space: `O(n)` for the map.

## Common mistakes

- Forgetting the empty prefix: the map must start with `{0: 1}`, or ranges starting at index 0 are missed.
- Using a sliding window – it fails with negative numbers.
- Counting with a 32-bit integer although the answer can exceed 2³¹.
