Numbers arrive one at a time. After each arrival you may be asked for the **median** of all numbers seen so far: the middle value after sorting, or the average of the two middle values if the count is even.

Implement the class `RunningMedian`:

- `RunningMedian()` creates an empty collection.
- `void add(int num)` adds `num`.
- `double median()` returns the median of all numbers added so far. Answers within `10⁻⁵` of the exact value are accepted.

**Constraints:**

- `-10⁵ <= num <= 10⁵`
- `median` is only called after at least one `add`.
- At most `5 · 10⁴` calls are made to `add` and `median` in total.

**Follow-up:** Can every call run in `O(log n)` time?
