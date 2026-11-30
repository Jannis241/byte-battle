class Solution:
    def goodNodes(self, root: Optional[TreeNode]) -> int:
        parent = {root: None}
        order = [root]
        for node in order:
            for child in (node.left, node.right):
                if child:
                    parent[child] = node
                    order.append(child)
        good = 0
        for node in order:
            p = parent[node]
            while p is not None and p.val <= node.val:
                p = parent[p]
            if p is None:
                good += 1
        return good
