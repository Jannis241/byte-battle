## Intuition

This looks like Fewest Coins, but counting brings a new trap: the staircase-style recurrence `ways[a] = Σ ways[a − c]` counts **sequences**, so `1+2` and `2+1` are counted twice. To count each **combination** once, fix an order in which decisions are made: decide how many coins of the first value to use, then of the second, and so on.

That gives a 2-D state: `ways[i][a]` = the number of ways to pay `a` using only the first `i` coin values. For coin value `c` there are two options: use no more `c`s (`ways[i−1][a]`) or use one more `c` (`ways[i][a − c]` – still allowed to use more). Filling the table row by row needs only one row, if amounts are processed in **increasing** order.

## Approach 1: Recursion over coin types

`count(i, a)`: either skip coin `i` or use it once more and stay at `i`.

**Complexity**

- Time: exponential without memoization.
- Space: `O(n + amount)` for the recursion.

## Approach 2: One row, coins outside

```
ways = [1] + [0] * amount        # one way to pay 0: no coins
for c in coins:                  # coin types one after another
    for a in range(c, amount + 1):
        ways[a] += ways[a - c]   # ways[a - c] already allows more c's
return ways[amount]
```

**Complexity**

- Time: `O(n · amount)`
- Space: `O(amount)`

## Common mistakes

- Putting the amount loop outside and the coin loop inside – that counts ordered sequences, e.g. 3 instead of 2 for amount 3 with coins `[1, 2]`.
- Forgetting `ways[0] = 1`.
