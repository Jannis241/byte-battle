## Intuition

Dynamic programming starts with a question about the **last step**: how did you get to the top? Either from step `n − 1` or from step `n − 2`. If you knew the cheapest way to reach each of them, the answer would be a simple minimum. That turns one big question into a chain of small ones, each answered from the two before it.

## Approach 1: Plain recursion

`reach(i) = min(reach(i − 1) + cost[i − 1], reach(i − 2) + cost[i − 2])` with `reach(0) = reach(1) = 0`, computed recursively.

**Complexity**

- Time: `O(2ⁿ)` – the same `reach(i)` is computed over and over.
- Space: `O(n)` recursion.

## Approach 2: Memoization or a table

Store every `reach(i)` the first time it is computed (memoization), or fill an array from `i = 2` upwards (tabulation). Each value is computed once.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Approach 3: Two variables

`reach(i)` only needs the two previous values, so keep just those:

```
a, b = 0, 0                 # reach(i − 2), reach(i − 1)
for i in range(2, n + 1):
    a, b = b, min(b + cost[i - 1], a + cost[i - 2])
return b
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Treating the last step as the top – the top is *past* the last step.
- Paying for the starting step twice or forgetting that you may start on step 1.
