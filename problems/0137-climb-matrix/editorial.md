## Intuition

From each cell, the longest climb is `1 +` the longest climb from its best **larger** neighbour – it does not matter how we arrived at the cell. Because values strictly increase along a path, the recursion can never come back to a cell it is currently working on: the "depends on" relation has no cycles. That is exactly what a DP needs: overlapping subproblems (many paths pass through the same cell) without cycles.

The grid is secretly a **directed acyclic graph** with an edge from each cell to every larger neighbour, and we want its longest path.

## Approach 1: DFS from every cell

Start a plain DFS from every cell and explore all increasing paths.

**Complexity**

- Time: exponential – on a gently rising grid the number of increasing paths explodes.
- Space: `O(m · n)` for the recursion.

## Approach 2: DFS with memoization

```
@cache
def best(r, c):
    longest = 1
    for each neighbour (nr, nc) with grid[nr][nc] > grid[r][c]:
        longest = max(longest, 1 + best(nr, nc))
    return longest

return max(best(r, c) for every cell)
```

**Complexity**

- Time: `O(m · n)` – each cell is computed once and looks at 4 neighbours.
- Space: `O(m · n)`

## Approach 3: Topological order without recursion

Cells with no larger neighbour are path ends (length 1). Remove them; the cells that now have no remaining larger neighbour end paths of length 2; and so on. Counting these layers – Kahn's algorithm on the DAG – gives the answer without deep recursion. Sorting the cells by value and filling `best` from the highest value down works as well (`O(mn log mn)`).

## Common mistakes

- Using a `visited` set as in normal DFS – it is not needed (values strictly increase) and it breaks memoization.
- Allowing equal neighbours: the path must be **strictly** increasing.
