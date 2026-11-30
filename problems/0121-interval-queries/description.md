`intervals[i] = [left, right]` is the closed interval of all integers from `left` to `right`; its **size** is `right − left + 1`. For every `queries[j]`, find the **smallest size** of an interval that contains `queries[j]`, or `-1` if no interval contains it.

Return the answers in the order of the queries.

**Constraints:**

- `1 <= intervals.length, queries.length <= 10⁵`
- `1 <= left <= right <= 10⁷`
- `1 <= queries[j] <= 10⁷`
