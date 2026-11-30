class Solution:
    def addLists(self, a: Optional[ListNode], b: Optional[ListNode]) -> Optional[ListNode]:
        def to_int(node):
            digits = []
            while node:
                digits.append(str(node.val))
                node = node.next
            return int(''.join(reversed(digits)))

        total = str(to_int(a) + to_int(b))
        dummy = tail = ListNode()
        for ch in reversed(total):
            tail.next = ListNode(int(ch))
            tail = tail.next
        return dummy.next
