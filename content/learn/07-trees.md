---
title: Tree Traversal
topic: binary-tree
summary: Depth-first with recursion or a stack, breadth-first with a queue – and how to carry information up and down.
problems: tree-height, tree-levels, valid-search-tree, common-ancestor
---
A binary tree node has a value and up to two children. Almost every tree problem is a traversal that either **passes information down** (from parent to children) or **returns information up** (from children to parent).

## Depth-first search

Recursion follows the shape of the tree:

```python
def height(node):
    if node is None:
        return 0
    return 1 + max(height(node.left), height(node.right))
```

- *Returning up:* height, size, "is this subtree valid?", "is the target in here?".
- *Passing down:* the allowed range of values in a binary search tree, the depth so far, the path sum so far.

A valid binary search tree is the classic case for passing down: every node must lie strictly between a lower and an upper bound that its ancestors define. Checking only parent and child is not enough.

## Breadth-first search

A queue visits the tree level by level – the natural fit for "per level" answers:

```python
level = [root] if root else []
while level:
    result.append([n.val for n in level])
    level = [c for n in level for c in (n.left, n.right) if c]
```

## Deep trees

A degenerate tree (every node has only one child) is a list in disguise: recursion goes as deep as the tree is high. Byte Battle gives solutions a large stack, but an explicit stack or BFS is the robust choice for 10⁵ nodes.

## Lowest common ancestor

Return up whether each subtree contains one of the two targets. The first node where both sides report a hit – or that is a target with a hit below it – is the answer.

## Complexity

A traversal visits each node once: **O(n)** time, **O(h)** space for DFS (h = height) and **O(w)** for BFS (w = widest level).
