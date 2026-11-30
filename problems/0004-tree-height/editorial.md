## Intuition

A tree is either empty or a root with two smaller trees below it. So the height follows from the heights of the two subtrees: one more than the larger one. Almost every tree problem starts with this shape – solve it for the children, then combine at the node.

## Approach 1: Recursion (depth-first)

The height follows the shape of the tree:

- the empty tree has height `0`,
- otherwise the height is `1 + max(height(left), height(right))`.

Every node is visited exactly once. The recursion goes as deep as the tree is high – for a degenerate tree (a chain) that is `n` levels.

**Complexity**

- Time: `O(n)`
- Space: `O(h)` for the call stack, where `h` is the height (`O(n)` in the worst case).

## Approach 2: Level by level (breadth-first)

Keep the nodes of the current level in a list. Replace it with the list of all their children and count how often this happens until the list is empty. The count is the height.

This avoids recursion entirely, which is useful when trees can be very deep.

**Complexity**

- Time: `O(n)`
- Space: `O(w)`, where `w` is the largest number of nodes on one level.

## Common mistakes

- Returning 0 for a leaf instead of 1 – here the height counts nodes, and only the empty tree has height 0.
- Counting edges instead of nodes (that gives `height − 1`).
- Forgetting that a degenerate tree is as deep as it has nodes; for very deep trees, the BFS version avoids recursion.
