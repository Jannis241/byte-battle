You are given an array of integers `nums` and an integer `target`.

Exactly one pair of **different positions** `i < j` satisfies `nums[i] + nums[j] == target`. Return that pair as the array `[i, j]`.

The two positions must be different, but the values stored there may be equal.

**Constraints:**

- `2 <= nums.length <= 10⁵`
- `-10⁹ <= nums[i] <= 10⁹`
- `-10⁹ <= target <= 10⁹`
- Exactly one pair `i < j` with `nums[i] + nums[j] == target` exists.

**Follow-up:** Checking every pair takes `O(n²)` time. Can you find the pair in `O(n)`?
