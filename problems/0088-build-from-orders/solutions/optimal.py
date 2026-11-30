class Solution:
    def buildTree(self, preorder: List[int], inorder: List[int]) -> Optional[TreeNode]:
        pos = {v: i for i, v in enumerate(inorder)}
        next_root = 0

        def build(lo: int, hi: int) -> Optional[TreeNode]:
            # the subtree whose in-order values are inorder[lo:hi]
            nonlocal next_root
            if lo == hi:
                return None
            node = TreeNode(preorder[next_root])
            next_root += 1
            m = pos[node.val]
            node.left = build(lo, m)
            node.right = build(m + 1, hi)
            return node

        return build(0, len(inorder))
