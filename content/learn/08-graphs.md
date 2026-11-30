---
title: Graphs: BFS, DFS and Topological Order
topic: graph
summary: Model the problem as nodes and edges, then explore with BFS or DFS, order with Kahn's algorithm or weigh with Dijkstra.
problems: count-islands, island-area, rotting-fruit, two-seas, captured-regions, network-groups, can-finish, course-order, word-chain, signal-spread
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

## Many sources at once

When several starting points spread **simultaneously** – rot from all rotten fruit, water from a whole coastline – put all of them into the queue at the start. One BFS then gives every cell its distance to the *nearest* source (Rotting Fruit). The same works for DFS when only reachability matters.

## Search from the other side

If the question is "which cells can reach X?", search **from X** with the edges reversed instead of starting a search from every cell. Two Seas climbs uphill from each coastline; Captured Regions marks everything reachable from the border, and whatever is left over is enclosed. This turns `O((m · n)²)` into `O(m · n)`.

## Topological order

For dependencies ("course b before course a"), Kahn's algorithm repeatedly takes a node without remaining prerequisites. If some nodes never become free, the dependencies contain a cycle and no order exists (Can Finish, Course Order).

## Trees among graphs

An undirected graph with `n` nodes is a tree when it is connected and has no cycle – and then it has exactly `n − 1` edges. Any two of these facts imply the third (Is It a Tree?). Adding one edge to a tree creates exactly one cycle; union-find finds the edge that closes it (Redundant Link).

## Weighted edges

With different edge weights BFS is no longer enough. Dijkstra's algorithm takes the closest unfinished node from a min-heap: **O((n + m) log n)**.

## Complexity

BFS and DFS visit every node and edge once: **O(n + m)** time and **O(n)** extra space.
