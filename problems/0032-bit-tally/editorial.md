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
