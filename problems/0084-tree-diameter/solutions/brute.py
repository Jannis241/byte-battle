class Solution:
    def diameter(self, root: Optional[TreeNode]) -> int:
        def depth(node):
            best, stack = 0, [(node, 1)]
            while stack:
                n, d = stack.pop()
                if n:
                    best = max(best, d)
                    stack.append((n.left, d + 1))
                    stack.append((n.right, d + 1))
            return best

        best, stack = 0, [root]
        while stack:
            node = stack.pop()
            if node:
                best = max(best, depth(node.left) + depth(node.right))
                stack.append(node.left)
                stack.append(node.right)
        return best
