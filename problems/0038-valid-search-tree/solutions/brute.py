class Solution:
    def isSearchTree(self, root: Optional[TreeNode]) -> bool:
        def values(node):
            out = []
            stack = [node]
            while stack:
                x = stack.pop()
                if x:
                    out.append(x.val)
                    stack.append(x.left)
                    stack.append(x.right)
            return out

        stack = [root]
        while stack:
            node = stack.pop()
            if node is None:
                continue
            if any(v >= node.val for v in values(node.left)):
                return False
            if any(v <= node.val for v in values(node.right)):
                return False
            stack.append(node.left)
            stack.append(node.right)
        return True
