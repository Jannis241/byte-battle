## Approach 1: Sort

Sort `nums` in descending order and return the element at index `k - 1`.

**Complexity**

- Time: `O(n log n)`
- Space: `O(n)` or `O(log n)` depending on the sort.

## Approach 2: Min-heap of size k

Walk through the array and keep the `k` largest values seen so far in a min-heap. When the heap grows beyond `k` elements, remove its minimum. At the end the heap holds the `k` largest values, and its minimum – the top of the heap – is the `k`-th largest.

**Complexity**

- Time: `O(n log k)`
- Space: `O(k)`

## Approach 3: Quickselect

Choose a pivot and partition the array into values larger than, equal to and smaller than the pivot. From the sizes of the three parts you know which part contains the `k`-th largest value; continue only there. With a random pivot each round discards a constant fraction of the elements on average.

Three-way partitioning matters: with many equal values, a two-way partition can degrade to quadratic time.

**Complexity**

- Time: `O(n)` on average, `O(n²)` in the (very unlikely) worst case.
- Space: `O(n)` for the partitions as written here; `O(1)` with in-place partitioning.
