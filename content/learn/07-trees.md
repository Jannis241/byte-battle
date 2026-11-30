---
title: Tree Traversal
topic: binary-tree
summary: Depth-first with recursion or a stack, breadth-first with a queue – and how to carry information up and down.
problems: mirror-tree, tree-height, same-tree, tree-diameter, balanced-check, subtree-check, tree-levels, right-side-view, good-nodes, valid-search-tree, kth-smallest-bst, common-ancestor, build-from-orders, max-path-sum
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

## Return one thing, record another

Some answers are not what the recursion naturally returns. The longest path in a tree bends at its highest node, so the recursion **returns** the depth (a parent can extend only one branch) while it **records** `depth(left) + depth(right)` in a variable outside – the best path bending at this node. Tree Diameter and Max Path Sum both work this way; in the latter, negative branches are cut with `max(0, gain)`.

Balanced Check uses a related trick: the height is returned, and a special value (`-1`) means "already unbalanced below", so one pass answers both questions.

## In-order on search trees

In-order traversal (left subtree, node, right subtree) visits a binary search tree in **sorted** order. "k-th smallest", "is this a valid search tree?" and "next larger value" all become questions about a sorted sequence – and an iterative traversal can stop early:

```python
stack, node = [], root
while stack or node:
    while node:
        stack.append(node)
        node = node.left
    node = stack.pop()      # values come out sorted
    ...
    node = node.right
```

## Rebuilding a tree from traversals

Pre-order starts with the root; in-order puts the left subtree before the root and the right subtree after it. Together they determine the tree: take the root from pre-order, split the in-order at it, recurse on both sides. A hash map from value to in-order position keeps this linear.

## Building on solved problems

Subtree Check is Same Tree applied at every node; Same Tree itself is a traversal of two trees in lockstep. When a new tree problem looks hard, ask which smaller tree question it contains.

## Complexity

A traversal visits each node once: **O(n)** time, **O(h)** space for DFS (h = height) and **O(w)** for BFS (w = widest level).
