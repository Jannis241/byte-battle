`intervals` is a list of closed intervals `[start, end]`, **sorted by start** and **without overlaps**. Insert `newInterval`, merging it with every interval it overlaps, and return the resulting list – again sorted and without overlaps.

As in Merge Intervals, two closed intervals overlap when they share at least one point: `[1, 5]` and `[5, 7]` overlap.

**Constraints:**

- `0 <= intervals.length <= 10⁴`
- `0 <= start <= end <= 10⁶` for every interval, including `newInterval`
- `intervals` is sorted by start and no two of its intervals overlap
