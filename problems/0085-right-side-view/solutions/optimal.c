/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* rightSideView(struct TreeNode* root, int* returnSize) {
    int cap = 1024, head = 0, tail = 0, count = 0, outCap = 64;
    struct TreeNode** queue = malloc(sizeof(struct TreeNode*) * cap);
    int* out = malloc(sizeof(int) * outCap);
    if (root) queue[tail++] = root;
    while (head < tail) {
        int end = tail; /* the current level is queue[head..end) */
        if (count == outCap) {
            outCap *= 2;
            out = realloc(out, sizeof(int) * outCap);
        }
        out[count++] = queue[end - 1]->val;
        for (; head < end; head++) {
            struct TreeNode* node = queue[head];
            if (tail + 2 > cap) {
                cap *= 2;
                queue = realloc(queue, sizeof(struct TreeNode*) * cap);
            }
            if (node->left) queue[tail++] = node->left;
            if (node->right) queue[tail++] = node->right;
        }
    }
    free(queue);
    *returnSize = count;
    return out;
}
