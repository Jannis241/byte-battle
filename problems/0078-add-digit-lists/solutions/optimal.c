struct ListNode* addLists(struct ListNode* a, struct ListNode* b) {
    struct ListNode dummy = {0, NULL};
    struct ListNode* tail = &dummy;
    int carry = 0;
    while (a || b || carry) {
        int total = carry + (a ? a->val : 0) + (b ? b->val : 0);
        struct ListNode* node = malloc(sizeof(struct ListNode));
        node->val = total % 10;
        node->next = NULL;
        carry = total / 10;
        tail->next = node;
        tail = node;
        if (a) a = a->next;
        if (b) b = b->next;
    }
    return dummy.next;
}
