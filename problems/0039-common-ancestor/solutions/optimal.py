class Solution:
    def commonAncestor(self, root: Optional[TreeNode], p: int, q: int) -> int:
        # iterative post-order: found[node] = targets in its subtree
        found = {}
        stack = [(root, False)]
        while stack:
            node, done = stack.pop()
            if node is None:
                continue
            if not done:
                stack.append((node, True))
                stack.append((node.left, False))
                stack.append((node.right, False))
                continue
            count = (node.val == p) + (node.val == q)
            count += found.get(id(node.left), 0) + found.get(id(node.right), 0)
            if count == 2:
                return node.val
            found[id(node)] = count
        return root.val
