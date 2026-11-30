/* binary min-heap of list nodes, ordered by value */
static void sift_down(struct ListNode** h, int n, int i) {
    for (;;) {
        int s = i, l = 2 * i + 1, r = l + 1;
        if (l < n && h[l]->val < h[s]->val) s = l;
        if (r < n && h[r]->val < h[s]->val) s = r;
        if (s == i) return;
        struct ListNode* t = h[i];
        h[i] = h[s];
        h[s] = t;
        i = s;
    }
}

struct ListNode* mergeLists(struct ListNode** lists, int listsSize) {
    struct ListNode** heap = malloc(sizeof(struct ListNode*) * (listsSize + 1));
    int n = 0;
    for (int i = 0; i < listsSize; i++)
        if (lists[i]) heap[n++] = lists[i];
    for (int i = n / 2 - 1; i >= 0; i--) sift_down(heap, n, i);
    struct ListNode dummy = {0, NULL};
    struct ListNode* tail = &dummy;
    while (n > 0) {
        struct ListNode* node = heap[0];
        tail->next = node;
        tail = node;
        if (node->next) heap[0] = node->next;
        else heap[0] = heap[--n];
        sift_down(heap, n, 0);
    }
    tail->next = NULL;
    free(heap);
    return dummy.next;
}
