---
title: Heaps
topic: heap
summary: Always know the smallest (or largest) element, with O(log n) inserts and removals.
problems: stone-smash, stream-kth, kth-largest, closest-points, task-cooldown, running-median, frequent-values, merge-sorted-lists, room-bookings, signal-spread
---
A binary heap keeps its smallest element at the top. `push` and `pop` cost **O(log n)**, looking at the top costs **O(1)**. It is the tool for "the k best", "the next event" and "the closest unfinished node".

## Top k with a small heap

To find the k largest values, keep a **min-heap of size k**: its top is the weakest of the current top k, so a new value only enters if it beats that top.

```python
import heapq
heap = []
for x in nums:
    heapq.heappush(heap, x)
    if len(heap) > k:
        heapq.heappop(heap)      # drop the smallest
return heap[0]                   # the k-th largest
```

That is **O(n log k)** instead of sorting everything in O(n log n).

## Events in time order

For intervals, sort by start time and keep a min-heap of end times of everything still running. Before a new interval starts, pop all that ended – the heap size is the number of overlapping intervals.

## Repeatedly take the largest

Simulations that always act on the current maximum – smash the two heaviest stones, run the task kind with the most work left – need a max-heap, because the collection changes after every step. When an element must wait before it can be chosen again (a cooldown), park it in a queue with the time it becomes available and push it back into the heap when that time comes (Task Cooldown).

## Two heaps for the median

A max-heap holds the lower half, a min-heap the upper half, and their sizes differ by at most one. The median is at one or both tops.

## Language notes

- Python's `heapq` is a min-heap; push `-x` for a max-heap.
- Rust's `BinaryHeap` is a max-heap; wrap values in `std::cmp::Reverse` for a min-heap.
- C has no heap: an array with sift-up and sift-down is about 20 lines.

## Complexity

**O(log n)** per push/pop, **O(n)** to build a heap from n values at once.
