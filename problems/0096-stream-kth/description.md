Design a class that reports the `k`-th largest value of a growing stream of numbers (counting duplicates: in `[5, 5, 3]` the 2nd largest is `5`).

- `KthLargest(k, nums)` starts with the values in `nums`.
- `add(val)` adds `val` to the stream and returns the `k`-th largest value of everything added so far.

**Constraints:**

- `1 <= k <= 5 · 10⁴`, `0 <= nums.length <= 5 · 10⁴`
- `-10⁴ <= nums[i], val <= 10⁴`
- at most `5 · 10⁴` calls to `add`
- when `add` returns, the stream holds at least `k` values
