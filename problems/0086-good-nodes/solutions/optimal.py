class Solution:
    def goodNodes(self, root: Optional[TreeNode]) -> int:
        good = 0
        stack = [(root, float('-inf'))]
        while stack:
            node, best = stack.pop()
            if node is None:
                continue
            if node.val >= best:
                good += 1
            best = max(best, node.val)
            stack.append((node.left, best))
            stack.append((node.right, best))
        return good
