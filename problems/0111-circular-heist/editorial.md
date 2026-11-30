## Intuition

The circle adds exactly one constraint to Quiet Heist: the first and the last house exclude each other. A common DP trick for such a constraint is to **split into cases** that each remove it: in any valid plan, the first house is not taken *or* the last house is not taken. Each case is a plain line of houses, which you already know how to solve.

## Approach 1: Try every choice

Decide take/skip for each house recursively, respecting both neighbour rules.

**Complexity**

- Time: `O(2ⁿ)`
- Space: `O(n)`

## Approach 2: Two line problems

```
def line(houses):
    take, skip = 0, 0          # best with the previous house taken / not taken
    for x in houses:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)

answer = nums[0] if n == 1 else max(line(nums[1:]), line(nums[:-1]))
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)` besides the slices (pass index ranges to avoid them).

## Common mistakes

- Forgetting the single-house case: both slices are empty.
- Solving the circle as a line and then "fixing" the answer if both ends were taken – the best plan without one end can be very different.
