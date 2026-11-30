## Intuition

Treat each point as a node and every pair of points as an edge whose weight is their distance. A cheapest set of edges that connects all nodes never contains a cycle (dropping an edge of a cycle keeps everything connected and saves money), so it is a tree with `n − 1` edges: a **minimum spanning tree** (MST).

Both classic MST algorithms are greedy, and both rest on the same *cut property*: split the nodes into two groups in any way – the cheapest edge crossing between them belongs to some MST.

- **Kruskal** looks at edges from cheapest to most expensive and adds an edge if it joins two different components.
- **Prim** grows one tree from a start node and always adds the cheapest edge leaving the tree.

## Approach 1: Kruskal with union-find

List all `n(n−1)/2` edges, sort them and add edges whose endpoints are not yet connected; stop after `n − 1` edges.

**Complexity**

- Time: `O(n² log n)` – sorting all pairs.
- Space: `O(n²)` for the edge list.

## Approach 2: Prim with an array

Here every pair is an edge (a *dense* graph), so a heap does not help. Keep `dist[v]` = the cheapest wire from `v` to the tree built so far:

```
dist = [inf] * n
dist[0] = 0
in_tree = [False] * n
total = 0
for _ in range(n):
    u = the point not in the tree with the smallest dist
    in_tree[u] = True
    total += dist[u]
    for v not in the tree:
        dist[v] = min(dist[v], distance(u, v))
return total
```

**Complexity**

- Time: `O(n²)` – `n` rounds, each scanning all points.
- Space: `O(n)`

## Common mistakes

- Using a heap-based Prim on the complete graph: it pushes up to `n²` entries and is slower than the plain array.
- Connecting each point to its nearest neighbour only – that can leave several separate clusters.
