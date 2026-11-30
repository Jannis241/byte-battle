## Intuition

Both cases – "found" and "where it would go" – have the same answer: the **first index whose value is at least `target`**. Searching for the first position where a yes/no question becomes true is the most useful binary-search template, because it never needs special cases for "not found".

## Approach 1: Scan

Walk from the left and return the first index `i` with `nums[i] >= target`, or `n` if there is none.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Approach 2: Binary search for the first "yes"

Keep the range `[lo, hi)` that still contains the answer, starting with `lo = 0`, `hi = n` (the answer may be `n`):

```
while lo < hi:
    mid = (lo + hi) // 2
    if nums[mid] >= target: hi = mid      # mid could be the answer
    else:                   lo = mid + 1  # the answer is to the right
return lo
```

The range shrinks in every step and `lo` ends exactly on the boundary.

**Complexity**

- Time: `O(log n)`
- Space: `O(1)`

## Common mistakes

- Starting with `hi = n − 1`: then "insert at the end" can never be returned.
- Mixing an inclusive loop condition (`lo <= hi`) with `hi = mid`, which loops forever.
