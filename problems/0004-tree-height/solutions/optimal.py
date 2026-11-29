class Solution:
    def treeHeight(self, root: Optional[TreeNode]) -> int:
        height = 0
        level = [root] if root is not None else []
        while level:
            height += 1
            children = []
            for node in level:
                if node.left is not None:
                    children.append(node.left)
                if node.right is not None:
                    children.append(node.right)
            level = children
        return height
