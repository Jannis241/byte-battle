## Intuition

Without the stop limit, this is a textbook Dijkstra. The limit breaks it: the cheapest way to reach a city may use many stops, while a slightly more expensive way with fewer stops is the only one that can still continue to `dst`. The state is no longer just "city" but "city and number of flights used".

The cleanest fix is to build the answer **by number of flights**. Let `price[v]` be the cheapest way to reach `v` using **at most `i`** flights. One more round of relaxing every flight gives the prices for at most `i + 1` flights – this is Bellman-Ford, stopped after `k + 1` rounds. The only subtlety: within one round, read from the prices of the **previous** round, or a single round could chain several flights.

## Approach 1: Try every route

Depth-first search over all routes from `src` with at most `k + 1` flights, keeping the cheapest that ends at `dst`.

**Complexity**

- Time: exponential – up to `n^(k+1)` routes in a dense network.
- Space: `O(k)` for the recursion.

## Approach 2: Bellman-Ford with k + 1 rounds

```
price = [inf] * n
price[src] = 0
for _ in range(k + 1):
    nxt = price[:]                      # read the previous round only
    for a, b, p in flights:
        if price[a] + p < nxt[b]:
            nxt[b] = price[a] + p
    price = nxt
return price[dst] if price[dst] < inf else -1
```

**Complexity**

- Time: `O(k · m)` for `m` flights.
- Space: `O(n)`

A Dijkstra variant also works when the heap holds `(price, city, flights used)` and a city may be expanded again with fewer flights used – but the round-based version is shorter and harder to get wrong.

## Common mistakes

- Updating `price` in place within a round: a route of three flights could then appear after one round.
- Confusing stops and flights: `k` stops means `k + 1` flights.
