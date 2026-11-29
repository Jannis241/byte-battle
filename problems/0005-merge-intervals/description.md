You are given a list of closed intervals, where `intervals[i] = [start, end]` contains every number `x` with `start <= x <= end`.

Two intervals **overlap** when they have at least one point in common – so `[1, 5]` and `[5, 7]` overlap, but `[1, 4]` and `[5, 7]` do not.

Merge overlapping intervals until no two of them overlap, and return the result sorted by start.

**Constraints:**

- `1 <= intervals.length <= 10⁴`
- `intervals[i].length == 2`
- `0 <= start <= end <= 10⁶`
