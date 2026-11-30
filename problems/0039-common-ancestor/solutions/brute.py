class Solution:
    def commonAncestor(self, root: Optional[TreeNode], p: int, q: int) -> int:
        def contains(node, v):
            stack = [node]
            while stack:
                x = stack.pop()
                if x:
                    if x.val == v:
                        return True
                    stack.append(x.left)
                    stack.append(x.right)
            return False

        node = root
        while True:
            if node.left and contains(node.left, p) and contains(node.left, q):
                node = node.left
            elif node.right and contains(node.right, p) and contains(node.right, q):
                node = node.right
            else:
                return node.val
