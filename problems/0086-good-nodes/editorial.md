## Intuition

Many tree problems pass information **downward**: each node gets something from its parent (here: the largest value seen so far on the way down) and hands an updated version to its children. Contrast this with Tree Diameter or Balanced Check, where information flows **upward**. Asking "does this node need something from above or from below?" decides the shape of the traversal.

## Approach 1: Walk up from every node

Store parent pointers; for every node walk to the root and check for a larger value.

**Complexity**

- Time: `O(n · h)` – up to `O(n²)` for a chain.
- Space: `O(n)`

## Approach 2: DFS carrying the path maximum

Push `(root, -∞)`. For each `(node, best)` taken off the stack: if `node.val >= best`, count it; then push both children with `max(best, node.val)`.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` with a stack (`O(w)` with a BFS queue – both work, as each node only needs its own path's maximum).

## Common mistakes

- Using `>` instead of `>=`: a node equal to the path maximum is still good.
- Comparing only with the parent instead of the whole path.
