---
title: Two Pointers
topic: two-pointers
summary: Two indices that move towards each other or in the same direction replace a nested loop.
problems: mirror-phrase, sorted-pair-sum, triple-zero, widest-reservoir, color-sort, trapped-rainwater, list-middle, drop-from-end
---
Many problems on arrays and lists only need two positions at a time. If you can decide after each comparison which of the two positions is **finished**, you can move it and never look back – one pass instead of all pairs.

## Opposite ends

Start with `left = 0` and `right = n - 1` and move them towards each other.

```python
left, right = 0, len(s) - 1
while left < right:
    if s[left] != s[right]:
        return False
    left += 1
    right -= 1
return True
```

The key question is always: *why is it safe to discard the element I move past?* For the widest reservoir, the shorter wall limits every container that uses it, so moving the shorter wall inwards cannot lose the best answer.

## Same direction: slow and fast

Two pointers can also walk the same way at different speeds:

- **Middle of a list:** `fast` moves two nodes per step, `slow` one. When `fast` reaches the end, `slow` is in the middle.
- **n-th from the end:** let `fast` run `n` nodes ahead, then move both until `fast` falls off the end.
- **Compacting an array in place:** a `write` pointer trails a `read` pointer.

## When it applies

- The input is **sorted**, or the order gives you a monotone rule for which side to move.
- You only need a pair or a range, not all subsets.

## Complexity

Each pointer moves at most `n` times: **O(n)** time and **O(1)** extra space.
