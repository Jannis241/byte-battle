## Intuition

The tempting idea – "follow the right children" – fails as soon as a left subtree is deeper than the right one: its nodes stick out below and are visible. What you see is the **last node of every level**, which is exactly what a level-by-level traversal gives you.

## Approach 1: Breadth-first search by levels

Keep the current level as a list. Record its last node, then build the next level from the children (left before right). Stop when a level is empty.

**Complexity**

- Time: `O(n)`
- Space: `O(w)` – `w` is the largest level width.

## Approach 2: Depth-first search, right child first

Visit nodes in the order node → right subtree → left subtree and remember the depth. The first node seen at a new depth (`depth == len(answer)`) is the rightmost one on that level.

**Complexity**

- Time: `O(n)`
- Space: `O(h)`

## Common mistakes

- Only walking right children: `[1, 2, 3, 4]` must show `4`.
- Mixing levels in BFS: process exactly the nodes that were in the queue when the level started.
