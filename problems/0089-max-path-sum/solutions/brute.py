class Solution:
    def maxPathSum(self, root: Optional[TreeNode]) -> int:
        def down(start):
            # best sum of a path that starts at `start` and only goes down
            best, stack = start.val, [(start, start.val)]
            while stack:
                node, total = stack.pop()
                best = max(best, total)
                for child in (node.left, node.right):
                    if child:
                        stack.append((child, total + child.val))
            return best

        best, stack = root.val, [root]
        while stack:
            node = stack.pop()
            total = node.val
            for child in (node.left, node.right):
                if child:
                    total += max(0, down(child))
                    stack.append(child)
            best = max(best, total)
        return best
