## Intuition

We know exactly which numbers **should** be there: `0, 1, …, n`. Anything that combines "what should be there" with "what is there" so that matching numbers cancel leaves the missing one.

- **Sum:** `0 + 1 + … + n = n(n + 1)/2`; subtracting the actual sum leaves the gap.
- **XOR:** `x ^ x = 0`. XOR all numbers `0 … n` and all values in `nums`; every present number appears twice and cancels, the missing one remains. This is the trick from Lonely Number with the "should be there" list added in. Unlike the sum, it can never overflow.

## Approach 1: Check every candidate

For each `x` in `0 … n`, scan `nums` for it.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: A set

Put the values into a set and look for the gap: `O(n)` time, `O(n)` space.

## Approach 3: XOR

```
result = n                  # index n has no slot in nums
for i, x in enumerate(nums):
    result ^= i ^ x
return result
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Forgetting `n` itself – the indices only go up to `n − 1`.
- Sorting first: `O(n log n)` works but misses the point.
