class Solution:
    def reverseGroups(self, head: Optional[ListNode], k: int) -> Optional[ListNode]:
        dummy = ListNode(0, head)
        before = dummy
        while True:
            node = before
            for _ in range(k):
                node = node.next
                if node is None:
                    return dummy.next
            first, after = before.next, node.next
            prev, cur = after, first
            while cur is not after:
                cur.next, prev, cur = prev, cur, cur.next
            before.next = prev
            before = first
