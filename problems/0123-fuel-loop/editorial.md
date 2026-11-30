## Intuition

Two observations turn an `O(n²)` simulation into a single pass.

1. **The total decides whether any start works.** If all fuel together is less than the whole loop costs, no start can work. (The converse is true as well – see below.)
2. **A failed run rules out every station it passed.** Start at `a` and run dry on the way from `b` to `b + 1`. Every station `k` between `a` and `b` was reached with a tank of zero or more. Starting at `k` with an empty tank can only be worse, so it also fails at `b` at the latest. The next candidate is `b + 1` – none in between need to be tried.

So walk through the stations once. Whenever the tank since the current start goes negative, restart at the next station. If the total is not negative, the last start is a valid answer: the part from that start to the end of the array never goes negative, and the part before it is covered by the surplus that the total guarantees. By observation 2 it is also the **smallest** valid start, because every earlier station was ruled out.

## Approach 1: Simulate from every station

For each start, drive around and stop as soon as the tank goes negative.

**Complexity**

- Time: `O(n²)`
- Space: `O(1)`

## Approach 2: One pass with restarts

```
total = tank = start = 0
for i in range(n):
    gain = fuel[i] - cost[i]
    total += gain
    tank += gain
    if tank < 0:        # cannot leave station i when starting at `start`
        start = i + 1
        tank = 0
return start if total >= 0 else -1
```

**Complexity**

- Time: `O(n)`
- Space: `O(1)`

## Common mistakes

- Resetting at `tank <= 0`: an exactly empty tank is allowed and must not trigger a restart, or the result is not the smallest valid start.
- Checking only `total >= 0` without tracking the start, or only the start without checking the total.
