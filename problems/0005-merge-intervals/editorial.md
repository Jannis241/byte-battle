## Approach 1: Merge any overlapping pair

Look for any two intervals `a` and `b` that overlap, which is the case exactly when `max(a.start, b.start) <= min(a.end, b.end)`. Replace them by `[min(a.start, b.start), max(a.end, b.end)]` and start over. When no pair overlaps any more, sort the result.

Every merge removes one interval, but finding a pair takes `O(n²)` comparisons.

**Complexity**

- Time: `O(n³)` in the worst case.
- Space: `O(n)`

## Approach 2: Sort by start, then sweep

Sort the intervals by start. Walk through them and keep the list `merged` of finished intervals:

- If the current interval starts at or before the end of the last merged interval, the two overlap: extend that interval's end to `max(lastEnd, end)`.
- Otherwise it starts after the last merged interval ends. Because every later interval starts even further right, nothing can reach back to the earlier ones, so the current interval starts a new merged interval.

The `max` matters: an interval such as `[4, 4]` inside `[1, 10]` must not shrink the end to `4`.

**Complexity**

- Time: `O(n log n)` for sorting; the sweep is `O(n)`.
- Space: `O(n)` for the result (plus whatever the sort needs).
