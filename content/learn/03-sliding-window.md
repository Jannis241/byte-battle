---
title: Sliding Window
topic: sliding-window
summary: Keep a contiguous range and update its summary as it slides, instead of recomputing it.
problems: stock-profit, best-window-sum, unique-run, letter-swaps, anagram-inside, window-max, smallest-cover
---
A *window* is a contiguous part `a[left..right]` of an array or string. Instead of recomputing something for every window from scratch, update it when the window moves: add what enters on the right, remove what leaves on the left.

## Fixed size

For windows of exactly `k` elements, slide by one step at a time:

```python
total = sum(a[:k])
best = total
for right in range(k, len(a)):
    total += a[right] - a[right - k]
    best = max(best, total)
```

## Variable size

For "the longest/shortest range that satisfies a condition" grow the window on the right and shrink it from the left as long as the condition is broken:

```python
last = {}            # character -> last position
left = best = 0
for right, ch in enumerate(s):
    if last.get(ch, -1) >= left:
        left = last[ch] + 1      # jump past the repeat
    last[ch] = right
    best = max(best, right - left + 1)
```

The window only moves forward: `left` and `right` each advance at most `n` times.

## What the window remembers

The window needs a summary that can be updated in `O(1)` when one element enters or leaves:

- **A sum** – Best Window Sum.
- **Letter counts** – two windows are anagrams when their counts agree. Tracking *how many* of the 26 counts currently match avoids comparing all of them (Anagram Inside).
- **A "still missing" counter** – for "the window must contain all of `t`", count down how many required characters are still missing; the window is valid at `missing == 0` (Smallest Cover).
- **The most frequent count** – a window can be made uniform with `k` changes when `length − maxCount ≤ k` (Letter Swaps).
- **The maximum** – cannot be "un-added" when an element leaves. A **monotonic deque** keeps candidate indices with decreasing values: drop smaller values at the back when a new one arrives, drop the front when it leaves the window (Window Maximum).

A window can also be just two indices with a rule, like the lowest price so far in Stock Profit.

## When it applies

- The answer is a **contiguous** subarray or substring.
- The condition is *monotone*: if a window is valid, so are the windows inside it (or outside it).
- Negative numbers can break monotonicity of sums – then prefix sums with a hash map are the tool instead.

## Complexity

**O(n)** time; the extra space is whatever the window summary needs (a counter, a set, a sum).
