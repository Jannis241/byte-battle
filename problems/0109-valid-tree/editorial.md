## Intuition

Three properties describe a tree with `n` nodes: it is **connected**, it has **no cycle**, and it has **exactly `n − 1` edges**. Any two of them imply the third. So check the cheap one – the edge count – and then only one of the other two. This kind of reasoning about invariants often turns a graph question into a single traversal.

## Approach 1: Cycle check and connectivity separately

Run a DFS from node 0 that remembers each node's parent: reaching an already visited node that is not the parent means a cycle. Then check that every node was visited.

**Complexity**

- Time: `O(n + e)`
- Space: `O(n + e)`

## Approach 2: Edge count plus union-find

If `len(edges) != n − 1`, return `false`. Otherwise add the edges to a union-find structure; an edge whose endpoints are already connected closes a cycle → `false`. If no edge does, the `n − 1` edges are acyclic, hence connected – a tree.

**Complexity**

- Time: `O(n + e · α(n))`
- Space: `O(n)`

## Common mistakes

- Checking only the edge count (example 3) or only connectivity.
- In the DFS cycle check, treating the edge back to the parent as a cycle.
