## Intuition

This is Tree Diameter with weights. A path bends at its highest node; below it, it continues into at most one branch on each side. The subtle point is that the recursion must return something **different** from what it maximizes:

- it **returns** the best *one-sided* downward path (a parent can only extend one branch of yours),
- it **records** the best *two-sided* path bending at the current node.

Negative branches are simply not taken: `max(0, gain)`.

## Approach 1: Try every node as the top

For every node, compute the best downward path into each child with a separate traversal, and combine.

**Complexity**

- Time: `O(n²)` for a chain-like tree.
- Space: `O(h)`

## Approach 2: One post-order pass

```
best = -∞
def gain(node):
    if node is None: return 0
    left  = max(0, gain(node.left))
    right = max(0, gain(node.right))
    best = max(best, node.val + left + right)   # path bending here
    return node.val + max(left, right)          # path a parent may extend
```

With `3 · 10⁴` nodes, a chain is very deep – an iterative post-order traversal avoids stack problems.

**Complexity**

- Time: `O(n)`
- Space: `O(h)`

## Common mistakes

- Starting `best` at 0: an all-negative tree has a negative answer.
- Returning `node.val + left + right` to the parent – a path cannot branch into both children *and* continue upward.
