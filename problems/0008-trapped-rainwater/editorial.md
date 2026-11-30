## Intuition

Look at a single column: the water above it rises to the **lower** of the highest wall on its left and the highest wall on its right, minus its own height. So the whole problem reduces to knowing, for every column, two maxima. Precomputing them costs two passes; the two-pointer version notices that the side with the smaller maximum is already decided and moves inward from there.

The key observation: above column `i` the water rises to

`level(i) = min(maxLeft(i), maxRight(i))`,

where `maxLeft(i)` is the highest wall among `heights[0..i]` and `maxRight(i)` the highest among `heights[i..n-1]` (both including `i`). The column holds `level(i) - heights[i]` units, which is never negative because both maxima include `heights[i]`.

## Approach 1: Look around every column

For each column scan to the left and to the right to find both maxima.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Precomputed maxima

Compute `maxLeft` in one pass from the left and `maxRight` in one pass from the right, then add up `min(maxLeft[i], maxRight[i]) - heights[i]`.

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the two arrays.

## Approach 3: Two pointers

Walk inwards with `lo` from the left and `hi` from the right, keeping `leftMax` (highest wall seen from the left) and `rightMax`.

If `heights[lo] <= heights[hi]`, the column `lo` is limited by the left side: somewhere on the right there is a wall at least as high as `heights[lo]`, so its level is exactly `leftMax` after updating it with `heights[lo]`. Add `leftMax - heights[lo]` and move `lo` right. Otherwise do the same mirrored for `hi`.

Use 64-bit integers for the total: `10⁵` columns can each hold up to `10⁹` units.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Using the nearest higher walls instead of the highest walls on each side.
- Forgetting the column's own height in `min(left, right) − height`.
- Overflow: heights up to 10⁹ over 10⁵ columns exceed 32 bits.
