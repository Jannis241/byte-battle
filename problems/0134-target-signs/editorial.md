## Intuition

Every number has two options, so there are `2ⁿ` sign patterns. But after the first `i` numbers, the only thing that matters for the rest is the **running sum** – not the signs that produced it. Since the total `S` is at most 1000, the running sum takes at most `2S + 1` values. Counting how many patterns reach each running sum turns the exponential search into a small table: `count[i][s]`.

A neat transformation makes it even simpler. Let `P` be the sum of the numbers with a `+`. Then the result is `P − (S − P) = 2P − S`, so we need `P = (S + target) / 2`. If that is not a non-negative integer, the answer is 0; otherwise we count the **subsets with sum `P`** – the counting version of Equal Halves.

## Approach 1: Try all sign patterns

Recursion with two branches per number.

**Complexity**

- Time: `O(2ⁿ)`
- Space: `O(n)`

## Approach 2: Count subsets with sum P

```
total = sum(nums)
if abs(target) > total or (total + target) % 2:
    return 0
p = (total + target) // 2
ways = [1] + [0] * p
for x in nums:
    for s in range(p, x - 1, -1):   # downwards: each number used at most once
        ways[s] += ways[s - x]
return ways[p]
```

**Complexity**

- Time: `O(n · S)`
- Space: `O(S)`

## Common mistakes

- Iterating the sums upwards in the subset count: a number could then be used twice.
- Forgetting that zeros double the count – `+0` and `−0` are different choices.
- Missing the parity and range checks before computing `P`.
