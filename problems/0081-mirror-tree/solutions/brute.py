class Solution:
    def mirror(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        def copy(node):
            if node is None:
                return None
            return TreeNode(node.val, copy(node.right), copy(node.left))

        return copy(root)
