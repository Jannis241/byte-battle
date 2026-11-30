## Intuition

"The `k` smallest of many" does not need everything sorted. Keep the best `k` candidates in a **max-heap**: its top is the *worst* of the current candidates, the one a better point should push out. Each point costs `O(log k)`, which beats sorting when `k` is small. This "heap of size k" pattern answers every top-k question.

## Approach 1: Sort by distance

Sort all points by `x² + y²` and take the first `k`.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)` (or `O(log n)` for an in-place sort)

## Approach 2: Max-heap of size k

For every point with squared distance `d`:

- if the heap has fewer than `k` points, push it;
- otherwise, if `d` is smaller than the distance at the top, replace the top.

At the end the heap holds the answer.

**Complexity**

- Time: `O(n log k)`
- Space: `O(k)`

## Approach 3: Quickselect

Partition the points around a random pivot distance, as in quicksort, but only continue on the side that contains position `k`.

**Complexity**

- Time: `O(n)` on average, `O(n²)` in the worst case.
- Space: `O(1)` extra (it rearranges the input).

## Common mistakes

- Using a min-heap of all `n` points: correct, but `O(n log n)` like sorting.
- Taking square roots – unnecessary, and floating-point rounding can reorder nearly equal distances.
