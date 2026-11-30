## Intuition

Sorting is usually the first step for interval problems – but here the list is already sorted, and using that is the point. The new interval affects only a **contiguous block** of intervals: everything before the block ends before it starts, everything after begins after it ends. So one left-to-right pass with three phases does it.

## Approach 1: Append, sort, merge

Add `newInterval`, sort by start, and run the Merge Intervals algorithm.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)`

## Approach 2: One pass in three phases

```
i, out = 0, []
while i < n and intervals[i][1] < new[0]:   # ends before the new one starts
    out.append(intervals[i]); i += 1
while i < n and intervals[i][0] <= new[1]:  # overlaps: grow the new interval
    new = [min(new[0], intervals[i][0]), max(new[1], intervals[i][1])]; i += 1
out.append(new)
out.extend(intervals[i:])                   # starts after the new one ends
```

**Complexity**

- Time: `O(n)`
- Space: `O(n)` for the output.

## Common mistakes

- Using `<=` in the first phase: `[1, 2]` and `[2, 3]` overlap and must merge.
- Forgetting to append the new interval when it comes after all others (or the list is empty).
