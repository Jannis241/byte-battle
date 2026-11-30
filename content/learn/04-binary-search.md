---
title: Binary Search
topic: binary-search
summary: Halve the search space with every step – on sorted arrays and on any yes/no question that flips only once.
problems: sorted-search, insert-position, matrix-search, rotation-point, steady-pace, mountain-peak, time-store, split-median, longest-rising-subsequence
---
Binary search finds a position in a **sorted** range of `n` elements in **O(log n)** steps: compare with the middle and throw away the half that cannot contain the answer.

## A template that does not loop forever

Search for the *first* position where a condition becomes true:

```python
lo, hi = 0, len(a)          # the answer is in [lo, hi]
while lo < hi:
    mid = (lo + hi) // 2
    if condition(mid):
        hi = mid             # mid could be the answer
    else:
        lo = mid + 1         # mid is too small
return lo                    # == len(a) if the condition is never true
```

With this half-open form the range always shrinks and `lo` ends on the boundary. For "find x", use `condition(mid) = a[mid] >= x` and check `a[lo] == x` at the end.

## Beyond sorted arrays

Binary search works on any **monotone** yes/no question:

- **Rotated arrays:** comparing `a[mid]` with the last element tells you on which side of the rotation point `mid` lies.
- **Answer search:** "what is the smallest capacity that works?" – if a capacity works, every larger one does too.
- **Patience sorting:** the longest increasing subsequence keeps a sorted list of tails and binary-searches where each new value goes.

## Pitfalls

- `mid = (lo + hi) / 2` can overflow in C and Rust for large indices – use `lo + (hi - lo) / 2`.
- Decide up front whether `hi` is inclusive or exclusive and stay consistent.

## Complexity

**O(log n)** comparisons; with a check that costs `O(c)`, the total is `O(c · log n)`.
