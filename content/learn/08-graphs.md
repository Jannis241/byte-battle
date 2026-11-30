---
title: Graphs: BFS, DFS and Topological Order
topic: graph
summary: Model the problem as nodes and edges, then explore with BFS or DFS, order with Kahn's algorithm or weigh with Dijkstra.
problems: count-islands, network-groups, course-order, word-chain, signal-spread
---
A graph is a set of nodes connected by edges. Many problems are graphs in disguise: grid cells are nodes with edges to their neighbours, words are nodes with edges between words that differ in one letter, courses are nodes with edges for prerequisites.

## Representation

Build an adjacency list once – a list of neighbours per node:

```python
adj = [[] for _ in range(n)]
for a, b in edges:
    adj[a].append(b)
    adj[b].append(a)      # leave out for directed graphs
```

For grids you do not need to build anything: the neighbours of `(r, c)` are the four cells around it.

## Exploring

- **DFS** (recursion or a stack) is enough to find what is connected – e.g. to count islands or groups.
- **BFS** (a queue) visits nodes in order of their distance in edges. The first time BFS reaches a node is along a **shortest path** when all edges count the same.

Mark nodes as visited *when you add them* to the queue, not when you take them out, or they get added many times.

## Topological order

For dependencies ("course b before course a"), Kahn's algorithm repeatedly takes a node without remaining prerequisites. If some nodes never become free, the dependencies contain a cycle and no order exists.

## Weighted edges

With different edge weights BFS is no longer enough. Dijkstra's algorithm takes the closest unfinished node from a min-heap: **O((n + m) log n)**.

## Complexity

BFS and DFS visit every node and edge once: **O(n + m)** time and **O(n)** extra space.
