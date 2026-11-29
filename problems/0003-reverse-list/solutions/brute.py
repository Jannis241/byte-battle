class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        values = []
        while head is not None:
            values.append(head.val)
            head = head.next
        dummy = ListNode()
        tail = dummy
        for v in reversed(values):
            tail.next = ListNode(v)
            tail = tail.next
        return dummy.next
