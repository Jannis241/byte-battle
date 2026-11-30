## Intuition

Merging takes maximums, so values can only go **up**. A triplet with any value above the target in the same position is poison: once merged in, that position can never come back down. Every other triplet is harmless – each of its values is at most the target's, so merging it in never overshoots.

That makes the choice greedy: take **all** harmless triplets. Taking more of them can only help reach the target values, never hurt. The answer is `true` exactly when their merge equals the target, i.e. when every position of the target is reached by at least one harmless triplet.

## Approach 1: Try every selection

Merge every non-empty subset of the triplets and compare with the target.

**Complexity**

- Time: `O(2ⁿ · n)`
- Space: `O(n)`

## Approach 2: Merge every harmless triplet

```
best = [0, 0, 0]
for a, b, c in triplets:
    if a <= target[0] and b <= target[1] and c <= target[2]:
        best = [max(best[0], a), max(best[1], b), max(best[2], c)]
return best == target
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Looking for a single triplet that matches one position of the target without checking its other positions.
- Searching for a "best" subset: there is no trade-off to optimize, since harmless triplets never hurt.
