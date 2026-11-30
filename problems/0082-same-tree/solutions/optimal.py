class Solution:
    def sameTree(self, a: Optional[TreeNode], b: Optional[TreeNode]) -> bool:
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
