class Solution:
    def reverseGroups(self, head: Optional[ListNode], k: int) -> Optional[ListNode]:
        values = []
        while head:
            values.append(head.val)
            head = head.next
        for start in range(0, len(values) - k + 1, k):
            values[start:start + k] = values[start:start + k][::-1]
        dummy = tail = ListNode()
        for v in values:
            tail.next = ListNode(v)
            tail = tail.next
        return dummy.next
