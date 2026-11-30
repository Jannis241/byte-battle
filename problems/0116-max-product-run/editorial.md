## Intuition

Best Stretch (maximum subarray sum) keeps one number per position: the best sum of a run ending there. For products this breaks, because a sign flip turns the **smallest** product into the **largest**: `-6 · -4 = 24`. So keep two numbers per position – the maximum and the minimum product of a run ending there. Extending a DP state with exactly the extra information a recurrence needs is a recurring idea.

## Approach 1: Every subarray

For every start, multiply forward and keep the best product.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: Track maximum and minimum

```
best = hi = lo = nums[0]
for x in nums[1:]:
    candidates = (x, x * hi, x * lo)
    hi, lo = max(candidates), min(candidates)
    best = max(best, hi)
```

`x` alone restarts the run (useful after a `0` or when the old run hurts).

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Updating `hi` first and then using the *new* `hi` to compute `lo`.
- Initializing `best` with 0 – for `[-3]` the answer is `-3`.
