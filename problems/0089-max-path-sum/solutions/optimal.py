class Solution:
    def maxPathSum(self, root: Optional[TreeNode]) -> int:
        gain = {None: 0}
        best = root.val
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
            left = max(0, gain[node.left])
            right = max(0, gain[node.right])
            best = max(best, node.val + left + right)
            gain[node] = node.val + max(left, right)
        return best
