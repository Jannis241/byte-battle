## Intuition

The process repeatedly asks "what are the largest elements right now?" while the collection keeps changing. That is exactly what a **priority queue** (heap) is for: the maximum in `O(1)`, removing it or inserting a new element in `O(log n)`. A sorted array would answer the question too, but every insertion would cost `O(n)`.

## Approach 1: Sort in every round

Sort, take the two last elements, append the difference, sort again.

**Complexity**

- Time: `O(n² log n)` (or `O(n²)` with insertion into a sorted list) – too slow for `10⁵` stones.
- Space: `O(n)`

## Approach 2: Max-heap

Build a max-heap from all weights in `O(n)`. While it holds at least two stones, pop `y` and then `x`; if `y > x`, push `y − x`. At the end return the remaining stone or `0`.

In Python, `heapq` is a min-heap – push `-weight` and negate when popping. Rust has `BinaryHeap` (a max-heap), and in C you write the two heap operations yourself: *sift up* after appending, *sift down* after moving the last element to the top.

**Complexity**

- Time: `O(n log n)` – every round removes at least one stone.
- Space: `O(n)`

## Common mistakes

- Forgetting the case where no stone is left (return `0`).
- Using a min-heap without negating the weights.
