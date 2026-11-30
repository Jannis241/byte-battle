## Intuition

Two neighbouring windows share all but two elements. Instead of adding `k` numbers again for every window, take the previous sum, add the element that enters on the right and subtract the one that leaves on the left. Every window then costs `O(1)`.

## Approach 1: Sum every window

For each start position `i` from `0` to `n - k`, add up `nums[i..i+k-1]` and keep the maximum.

With `n = 10⁵` and `k = 5·10⁴` that is more than `10⁹` additions.

**Complexity**

- Time: `O(n·k)`
- Space: `O(1)`

## Approach 2: Sliding window

When the window moves one step to the right, exactly one element leaves (`nums[i - k]`) and one enters (`nums[i]`). So the new sum is

`sum = sum + nums[i] - nums[i - k]`.

Compute the first window once, then slide it across the array in `n - k` constant-time steps and remember the largest sum.

Use a 64-bit integer for `sum`: a window can contain `10⁵` values of `10⁹` each. In C and Rust, convert before adding – `nums[i] - nums[i - k]` itself can already overflow 32 bits.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Using 32-bit integers: `k` values up to 10⁹ add up to far more than 2³¹.
- Starting `best` at 0 – all windows can be negative.
- Off-by-one when sliding: the element that leaves is `nums[right − k]`.
