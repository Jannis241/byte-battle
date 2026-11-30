A binary tree is a **search tree** if for every node `x`

- all values in the left subtree of `x` are **smaller** than `x.val`, and
- all values in the right subtree of `x` are **larger** than `x.val`.

Given the `root` of a binary tree, return `true` if it is a search tree. An empty tree is a search tree.

**Constraints:**

- the tree has `0` to `10⁴` nodes
- `-2³¹ <= node.val <= 2³¹ − 1`
