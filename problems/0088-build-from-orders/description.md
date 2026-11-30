`preorder` is the **pre-order** traversal (node, left subtree, right subtree) and `inorder` the **in-order** traversal (left subtree, node, right subtree) of the same binary tree with **distinct** values. Rebuild the tree and return its root.

**Constraints:**

- `1 <= preorder.length == inorder.length <= 10⁴`
- `-10⁴ <= value <= 10⁴`, all values are distinct
- both arrays are traversals of the same tree
