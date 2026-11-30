## Intuition

The median splits all values into a left half and a right half of equal size (the left one gets the extra value for odd totals). Such a split consists of a cut in `a` and a cut in `b`: if `i` values of `a` are on the left, then `j = half − i` values of `b` must be too. So there is only **one** number to search for – `i` – and whether a cut is too far left or right can be read off its four neighbouring values. That makes it a binary search.

## Approach 1: Merge

Merge the two sorted arrays (or just walk to the middle) and read the median.

**Complexity**

- Time: `O(m + n)`
- Space: `O(1)` when only walking to the middle.

## Approach 2: Binary search on the cut

Let `a` be the shorter array (swap otherwise), `half = (m + n + 1) / 2`. Search `i` in `[0, m]`, with `j = half − i`. Write `aL = a[i−1]`, `aR = a[i]`, `bL = b[j−1]`, `bR = b[j]`, using `−∞`/`+∞` when an index falls outside the array.

- `aL > bR`: too many values from `a` on the left → move `i` left;
- `bL > aR`: too few → move `i` right;
- otherwise the cut is valid: the median is `max(aL, bL)` for an odd total, else `(max(aL, bL) + min(aR, bR)) / 2`.

**Complexity**

- Time: `O(log min(m, n))`
- Space: `O(1)`

## Common mistakes

- Searching in the longer array: `j` can become negative.
- Forgetting the infinite sentinels for cuts at the very start or end of an array.
- Integer division when averaging two values: `(2 + 3) / 2` must be `2.5`.
