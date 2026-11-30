## Intuition

Without jokers, bracket checking needs one counter: the number of currently open brackets. It must never drop below zero and must be zero at the end.

With jokers, the counter can take several values at once – one per choice of jokers. Trying all `3^k` choices is far too slow, but the set of reachable counts has a simple shape: it is always a **contiguous range** `lo..hi`. Why? Start with `{0}`. A `'('` adds 1 to every value, a `')'` subtracts 1, and a joker turns each value `v` into `v-1, v, v+1` – shifting or widening a range gives a range again. Values below zero are dead (a `')'` without partner) and are cut off, which keeps it a range.

So two numbers describe everything:

- `hi` – the count if every joker so far opened a bracket. If even this drops below zero, no choice works.
- `lo` – the count if jokers closed brackets whenever possible (but never below zero).

At the end, the string can be balanced exactly when `0` is in the range, i.e. `lo == 0`.

## Approach 1: Track the set of possible counts

Keep the set of all reachable open counts and update it per character.

**Complexity**

- Time: `O(n²)` – the set can hold up to `n` values.
- Space: `O(n)`

## Approach 2: Only the range

```
lo = hi = 0
for ch in s:
    if ch == '(':
        lo, hi = lo + 1, hi + 1
    elif ch == ')':
        lo, hi = lo - 1, hi - 1
    else:
        lo, hi = lo - 1, hi + 1
    if hi < 0:            # too many ')' even if every joker opened
        return False
    lo = max(lo, 0)       # negative counts are impossible
return lo == 0
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Checking only that the number of `')'` never exceeds `'('` plus jokers – this misses `"*)("` style strings where an opening bracket is never closed.
- Forgetting to clamp `lo` at zero: then `lo` can wrongly signal that closing brackets are available.
