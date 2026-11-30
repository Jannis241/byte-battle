## Approach 1: Look at every value

The minimum of any array can be found in one pass. That is correct, but it reads all `n` values.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Approach 2: Binary search against the last element

A rotated array consists of two increasing runs: the *left run* (the part that was moved) and the *right run*, which starts with the minimum. Every value of the left run is larger than every value of the right run – in particular larger than the last element of the array.

So one comparison tells you which run `nums[mid]` belongs to:

- `nums[mid] > nums[hi]`: `mid` is in the left run, the minimum is to the right of `mid` → `lo = mid + 1`;
- otherwise `mid` is in the right run, the minimum is at `mid` or to its left → `hi = mid`.

When `lo == hi`, it points at the minimum. An array that was not rotated at all is just one right run, and the search ends at index 0.

Comparing with the *first* element instead does not work as easily: for a non-rotated array every element is larger than the first one, and the search would walk off in the wrong direction.

**Complexity**

- Time: `O(log n)`
- Space: `O(1)`
