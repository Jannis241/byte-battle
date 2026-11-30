class Solution:
    def mergeLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
        heads = list(lists)
        dummy = tail = ListNode()
        while True:
            best = -1
            for i, h in enumerate(heads):
                if h and (best < 0 or h.val < heads[best].val):
                    best = i
            if best < 0:
                break
            tail.next = heads[best]
            tail = tail.next
            heads[best] = heads[best].next
        tail.next = None
        return dummy.next
