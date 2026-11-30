---
title: Union-Find
topic: union-find
summary: Keep track of groups that merge over time – "are these two connected?" in almost constant time.
problems: network-groups, count-islands, island-area, redundant-link, valid-tree
---
Union-Find (also called a *disjoint set union*) maintains a partition of elements into groups. It supports two operations:

- `find(x)` – the representative of x's group;
- `union(a, b)` – merge the groups of a and b.

## Implementation

Every element points to a parent; a representative points to itself.

```python
parent = list(range(n))
size = [1] * n

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]   # path halving
        x = parent[x]
    return x

def union(a, b):
    a, b = find(a), find(b)
    if a == b:
        return False                    # already connected
    if size[a] < size[b]:
        a, b = b, a
    parent[b] = a                       # small tree under big tree
    size[a] += size[b]
    return True
```

The two tricks – **path compression** and **union by size** – keep the trees flat.

## Counting groups

Start with `n` groups and subtract one for every `union` that actually merged two groups. That answers "how many connected components are there?" without building an adjacency list.

## When to use it

- Edges arrive one by one and you need connectivity after each.
- Detecting a cycle in an undirected graph: an edge whose ends are already connected closes a cycle.
- Kruskal's minimum spanning tree.

For a single connectivity question on a fixed graph, DFS or BFS is just as good.

## Complexity

With both tricks, a sequence of m operations takes **O(m · α(n))**, where α grows so slowly that it is below 5 for any realistic n.
