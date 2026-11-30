struct ListNode* reorderList(struct ListNode* head) {
    struct ListNode *slow = head, *fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    struct ListNode *second = slow->next, *prev = NULL;
    slow->next = NULL;
    while (second) {
        struct ListNode* next = second->next;
        second->next = prev;
        prev = second;
        second = next;
    }
    struct ListNode *first = head;
    second = prev;
    while (second) {
        struct ListNode *n1 = first->next, *n2 = second->next;
        first->next = second;
        second->next = n1;
        first = n1;
        second = n2;
    }
    return head;
}
