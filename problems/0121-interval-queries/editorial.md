## Intuition

Each query alone is easy, but `10⁵ · 10⁵` checks are too many. The trick is to answer the queries **offline**, in sorted order instead of the given one. Sweeping from left to right, an interval *becomes available* when the sweep reaches its left end and *expires* after its right end. Among the available ones we want the smallest – a **min-heap** keyed by size, where expired intervals are removed lazily when they reach the top.

## Approach 1: Scan for every query

For every query, look at all intervals that contain it and take the smallest size.

**Complexity**

- Time: `O(n · q)`
- Space: `O(q)`

## Approach 2: Sorted sweep with a heap

1. Sort the intervals by `left`; sort the query **indices** by their value.
2. For each query `x` in increasing order:
   - push `(size, right)` for every interval with `left <= x` that has not been pushed yet;
   - pop while the top's `right < x` – it ended before `x` and also before every later query;
   - the answer is the top's size, or `-1` if the heap is empty.
3. Write the answer to the query's original index.

An interval that is buried under a smaller one may already have expired – that is fine, it only matters when it reaches the top, where it is checked.

**Complexity**

- Time: `O((n + q) log n)` – sorting plus each interval pushed and popped at most once.
- Space: `O(n + q)`

## Common mistakes

- Sorting the queries without remembering their original positions.
- Removing expired intervals only from the top once instead of in a loop.
