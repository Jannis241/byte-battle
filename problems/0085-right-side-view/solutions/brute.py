class Solution:
    def rightSideView(self, root: Optional[TreeNode]) -> List[int]:
        # DFS: node, then right subtree, then left subtree; the first node per depth is visible
        out = []
        stack = [(root, 0)]
        while stack:
            node, depth = stack.pop()
            if node:
                if depth == len(out):
                    out.append(node.val)
                stack.append((node.left, depth + 1))
                stack.append((node.right, depth + 1))
        return out
