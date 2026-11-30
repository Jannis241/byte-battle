## Approach 1: Linear scan

Look at every element until you find `target`. This ignores the order and needs up to `n` comparisons.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Approach 2: Binary search

Because the array is sorted, one comparison with the middle element tells you which half can contain `target`:

- `nums[mid] == target`: found it;
- `nums[mid] < target`: everything up to `mid` is too small, continue in the right half;
- `nums[mid] > target`: continue in the left half.

Keep a range `[lo, hi]` of positions that are still possible and halve it in every step. When the range is empty, `target` is not in the array.

Compute the middle as `lo + (hi - lo) / 2` – in C and Rust `lo + hi` can overflow for very large arrays.

**Complexity**

- Time: `O(log n)` – about 17 comparisons for 10⁵ elements.
- Space: `O(1)`
