## Intuition

Whether you can reach the goal at time `t` is a reachability question: can you get there through cells of height at most `t`? And it is **monotone** – if time `t` works, every later time works too. A route's real cost is therefore the **highest cell on it**, and we want the route whose highest cell is as low as possible (a *minimax* path).

Dijkstra solves exactly this when the path cost is combined with `max` instead of `+`: stepping into a cell of height `h` at time `t` costs `max(t, h)`. Like with sums, the cost never decreases along a route, which is all Dijkstra needs – so the first time the goal is taken from the heap, its time is optimal.

## Approach 1: Try every time

For `t = 0, 1, 2, …` run a BFS through cells with height `≤ t` and stop at the first `t` that reaches the goal.

**Complexity**

- Time: `O(n⁴)` – up to `n²` times, each with a BFS over `n²` cells.
- Space: `O(n²)`

## Approach 2: Binary search on the time

Monotonicity allows a binary search on `t` over `0 … n² − 1` with one BFS per guess.

**Complexity**

- Time: `O(n² log n)`
- Space: `O(n²)`

## Approach 3: Dijkstra with max

```
heap = [(grid[0][0], 0, 0)]
seen = {(0, 0)}
while heap:
    t, r, c = heappop(heap)
    if (r, c) == goal:
        return t
    for each neighbour (nr, nc) not in seen:
        seen.add((nr, nc))
        heappush(heap, (max(t, grid[nr][nc]), nr, nc))
```

**Complexity**

- Time: `O(n² log n)`
- Space: `O(n²)`

Because the heights are a permutation, there is a neat alternative: activate cells in order of height and join them with union-find; the answer is the height at which start and goal end up in the same component.

## Common mistakes

- Forgetting the start cell's own height: at time 0 you can only leave if `grid[0][0]` is at most the current time.
- Adding heights along the route as in ordinary Dijkstra – the cost is the maximum, not the sum.
