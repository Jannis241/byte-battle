An array of distinct integers was sorted in increasing order and then **rotated**: some number of elements (possibly none) was taken from the front and moved to the back, keeping their order. For example, `[2, 5, 9, 14, 19, 23]` rotated by three positions becomes `[14, 19, 23, 2, 5, 9]`.

Given the rotated array `nums`, return its **smallest** value.

**Follow-up:** can you do it with `O(log n)` comparisons?

**Constraints:**

- `1 <= nums.length <= 10⁵`
- `-10⁹ <= nums[i] <= 10⁹`
- all values are different, and `nums` is a rotation of an increasing array
