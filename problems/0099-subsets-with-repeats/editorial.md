## Intuition

With repeated values, "choose element `i` or not" creates the same subset several times: `[2]` from the first 2 or from the second. Sorting groups equal values, and then a simple rule removes every duplicate **before** it is created: at each level of the backtracking tree, a value may be chosen as the *next* element only **once** – skip `nums[i]` when it equals `nums[i − 1]` within the same loop. This "skip equal siblings" rule is the standard way to deduplicate backtracking results; Single-Use Combinations uses it again.

## Approach 1: All subsets, then deduplicate

Generate all `2ⁿ` subsets of the sorted array (bitmasks), store each as a tuple in a set.

**Complexity**

- Time: `O(n · 2ⁿ)`
- Space: `O(n · 2ⁿ)` for the set.

## Approach 2: Backtracking that skips equal siblings

```
nums.sort()
def build(start, path):
    answer.append(path[:])                 # every node of the tree is a subset
    for i in range(start, len(nums)):
        if i > start and nums[i] == nums[i - 1]:
            continue                        # same value already tried at this level
        path.append(nums[i])
        build(i + 1, path)
        path.pop()
```

The condition is `i > start`, not `i > 0`: choosing the second 2 *after* the first one (`[2, 2]`) is a different subset and must stay allowed.

**Complexity**

- Time: `O(n · 2ⁿ)` in the worst case (all values distinct).
- Space: `O(n)` besides the answer.

## Common mistakes

- Forgetting to sort – equal values must be neighbours for the skip rule.
- Using `i > 0` instead of `i > start`, which loses `[2, 2]`.
