class Solution:
    def isSubtree(self, root: Optional[TreeNode], sub: Optional[TreeNode]) -> bool:
        def same(a, b):
            stack = [(a, b)]
            while stack:
                x, y = stack.pop()
                if x is None and y is None:
                    continue
                if x is None or y is None or x.val != y.val:
                    return False
                stack.append((x.left, y.left))
                stack.append((x.right, y.right))
            return True

        stack = [root]
        while stack:
            node = stack.pop()
            if node:
                if node.val == sub.val and same(node, sub):
                    return True
                stack.append(node.left)
                stack.append(node.right)
        return False
