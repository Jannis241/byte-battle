## Intuition

Dropping the last bit of `x` gives `x >> 1`, a smaller number whose answer is already known. So `tally[x] = tally[x >> 1] + (x & 1)` – each entry in `O(1)` from an earlier one. This is DP on numbers: the subproblem is the same number without its last bit.

## Approach 1: Count every number's bits

For each `x`, repeatedly look at the lowest bit (`x & 1`) and shift right until `x` is 0. Each number has at most 17 bits here.

**Complexity**

- Time: `O(n log n)`
- Space: `O(1)` besides the answer.

## Approach 2: Reuse smaller answers

Shifting `x` one bit to the right drops its lowest bit and keeps all others. So

`tally[x] = tally[x >> 1] + (x & 1)`.

Since `x >> 1 < x`, the entry on the right is already known when we fill the array from 0 upwards.

Another neat recurrence: `x & (x − 1)` removes the lowest set bit of `x`, so `tally[x] = tally[x & (x − 1)] + 1` for `x > 0`.

**Complexity**

- Time: `O(n)`
- Space: `O(1)` besides the answer.

## Common mistakes

- Counting the bits of every number from scratch – correct, but `O(n log n)`.
- Missing parentheses: `tally[x >> 1] + x & 1` means `(tally[x >> 1] + x) & 1` in Python, C and Rust – write `+ (x & 1)`.
- Returning `n` entries instead of `n + 1` (0 is included).
