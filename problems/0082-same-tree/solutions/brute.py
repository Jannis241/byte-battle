class Solution:
    def sameTree(self, a: Optional[TreeNode], b: Optional[TreeNode]) -> bool:
        def serialize(root):
            out, queue = [], [root]
            for node in queue:
                if node is None:
                    out.append(None)
                else:
                    out.append(node.val)
                    queue.append(node.left)
                    queue.append(node.right)
            return out

        return serialize(a) == serialize(b)
