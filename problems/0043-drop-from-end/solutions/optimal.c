struct ListNode* dropFromEnd(struct ListNode* head, int k) {
    struct ListNode dummy = {0, head};
    struct ListNode *lead = head, *trail = &dummy;
    for (int i = 0; i < k; i++) lead = lead->next;
    while (lead) {
        lead = lead->next;
        trail = trail->next;
    }
    trail->next = trail->next->next;
    return dummy.next;
}
