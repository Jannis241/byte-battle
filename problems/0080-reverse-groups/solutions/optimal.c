struct ListNode* reverseGroups(struct ListNode* head, int k) {
    struct ListNode dummy = {0, head};
    struct ListNode* before = &dummy;
    for (;;) {
        struct ListNode* node = before;
        for (int i = 0; i < k; i++) {
            node = node->next;
            if (!node) return dummy.next;
        }
        struct ListNode *first = before->next, *after = node->next;
        struct ListNode *prev = after, *cur = first;
        while (cur != after) {
            struct ListNode* next = cur->next;
            cur->next = prev;
            prev = cur;
            cur = next;
        }
        before->next = prev;
        before = first;
    }
}
