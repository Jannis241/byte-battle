## Intuition

In a sorted array you know which way to go: a sum that is too small needs a larger value, one that is too large needs a smaller value. Starting at both ends, every comparison rules out one value for good.

## Approach 1: All pairs

Try every pair `i < j`.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Binary search for the partner

For each `i`, binary-search `target − nums[i]` in `nums[i+1 …]`.

**Complexity**

- Time: `O(n log n)`
- Space: `O(1)`

## Approach 3: Two pointers

Start with `left = 0`, `right = n − 1`:

- `nums[left] + nums[right] < target`: even the largest possible partner is too small for `nums[left]`, so `left` can never be part of the answer – move it right;
- `> target`: symmetrically, `right` is too large for every remaining partner – move it left;
- equal: done.

Each step discards one value, so the answer is found after at most `n − 1` steps.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Sums of two values near `±10⁹` exceed 32 bits – compute the sum in 64 bits (C and Rust).
- Moving both pointers at once skips pairs.
