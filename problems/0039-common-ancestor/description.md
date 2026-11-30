Given the `root` of a binary tree with **distinct** values and two values `p` and `q` that both occur in the tree, return the value of their **lowest common ancestor**: the deepest node that has both the node with value `p` and the node with value `q` in its subtree.

A node is in its own subtree, so a node can be the ancestor of itself.

**Constraints:**

- the tree has `2` to `10⁴` nodes
- `-10⁹ <= node.val <= 10⁹`, all values are distinct
- `p != q`, and both occur in the tree
