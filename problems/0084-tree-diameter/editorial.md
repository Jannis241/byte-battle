## Intuition

Every path in a tree has one **highest** node, where it bends. From there it goes down the left subtree as far as possible and down the right subtree as far as possible. So the longest path through a node is `depth(left) + depth(right)` – and the recursion that computes depths can update the best answer at every node on the way. The answer is a "global" maximum, while the function returns something else (a depth).

## Approach 1: Depths at every node

For every node, compute the depths of both subtrees separately and keep the best sum.

**Complexity**

- Time: `O(n²)` for a chain-like tree.
- Space: `O(h)`

## Approach 2: One post-order pass

```
best = 0
def depth(node):            # number of nodes on the longest downward path
    if node is None: return 0
    l, r = depth(node.left), depth(node.right)
    best = max(best, l + r) # edges of the longest path bending here
    return 1 + max(l, r)
```

**Complexity**

- Time: `O(n)`
- Space: `O(h)` – use an explicit post-order traversal for very deep trees.

## Common mistakes

- Only looking at paths through the root: in `[1, 2, null, 3, 4, …]` the longest path can live entirely in one subtree.
- Counting nodes instead of edges (off by one).
