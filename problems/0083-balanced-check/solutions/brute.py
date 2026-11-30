class Solution:
    def isBalanced(self, root: Optional[TreeNode]) -> bool:
        def height(node):
            best, stack = 0, [(node, 1)]
            while stack:
                n, d = stack.pop()
                if n:
                    best = max(best, d)
                    stack.append((n.left, d + 1))
                    stack.append((n.right, d + 1))
            return best

        stack = [root]
        while stack:
            node = stack.pop()
            if node:
                if abs(height(node.left) - height(node.right)) > 1:
                    return False
                stack.append(node.left)
                stack.append(node.right)
        return True
