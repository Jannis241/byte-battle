## Intuition

One extra edge in a tree creates exactly one **cycle**, and removing any edge of that cycle restores a tree. If you add the edges in the given order and keep track of connected groups, the first edge whose endpoints are *already* connected is the one that closes the cycle – and it is the cycle edge that comes **last** in the list, because all the other cycle edges were added before it. **Union-find** (disjoint set union) is the data structure for "are these connected?" while edges keep arriving.

## Approach 1: Try removing each edge

From the last edge to the first: remove it and check with BFS whether the remaining `n − 1` edges connect all nodes (then they form a tree).

**Complexity**

- Time: `O(n²)`
- Space: `O(n)`

## Approach 2: Union-find

Keep `parent[x]` (each group has one root). `find(x)` follows parents to the root, shortening the path on the way (*path compression*). For each edge `[a, b]`: if `find(a) == find(b)`, return the edge; otherwise link the two roots, attaching the smaller group to the larger (*union by size*).

**Complexity**

- Time: `O(n · α(n))` – `α` is the inverse Ackermann function, at most 4 for any realistic `n`.
- Space: `O(n)`

## Common mistakes

- Linking `a` to `b` instead of their roots, which breaks the groups.
- Forgetting path compression and union by size – correct, but chains of parents can get long.
