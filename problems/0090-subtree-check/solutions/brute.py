class Solution:
    def isSubtree(self, root: Optional[TreeNode], sub: Optional[TreeNode]) -> bool:
        # pre-order with null markers and separators: identical trees <=> identical strings
        def serialize(tree):
            out, stack = [], [tree]
            while stack:
                node = stack.pop()
                if node is None:
                    out.append('#')
                else:
                    out.append(str(node.val))
                    stack.append(node.right)
                    stack.append(node.left)
            return ',' + ','.join(out) + ','

        return serialize(sub) in serialize(root)
