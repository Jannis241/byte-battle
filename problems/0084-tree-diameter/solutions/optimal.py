class Solution:
    def diameter(self, root: Optional[TreeNode]) -> int:
        depth = {None: 0}
        best = 0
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
            l, r = depth[node.left], depth[node.right]
            best = max(best, l + r)
            depth[node] = 1 + max(l, r)
        return best
