## Intuition

Model the courses as a **directed graph** with an edge `before → course`. All courses can be completed exactly when the graph has **no cycle** – a cycle is a set of courses that all wait for each other. Detecting cycles in a directed graph is a core graph skill, with two classic methods: Kahn's algorithm (BFS on in-degrees) and DFS with three colours. Course Order then asks for the order itself, which Kahn's algorithm produces as a by-product.

## Approach 1: Search from every course

For every course, run a DFS along the edges and check whether it can come back to itself.

**Complexity**

- Time: `O(n · (n + p))`
- Space: `O(n + p)`

## Approach 2: Kahn's algorithm

1. Count for every course how many prerequisites it still has (its **in-degree**).
2. Put all courses with in-degree 0 into a queue.
3. Take a course out, count it as done, and decrease the in-degree of every course that needs it; those that reach 0 join the queue.
4. All courses can be finished iff the number of done courses is `n`.

Courses on a cycle never reach in-degree 0, so they are never taken.

## Approach 3: DFS with three colours

White = unvisited, grey = on the current DFS path, black = finished. Reaching a grey node again means a cycle. (Iteratively, to avoid deep recursion for long chains.)

**Complexity (Approaches 2 and 3)**

- Time: `O(n + p)`
- Space: `O(n + p)`

## Common mistakes

- Treating the graph as undirected: `0 → 1` and `0 → 2` plus `1 → 2` is not a cycle.
- Using only "visited" (two colours) in DFS: reaching a finished node is fine, only reaching a node *on the current path* is a cycle.
