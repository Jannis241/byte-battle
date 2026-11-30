int goodNodes(struct TreeNode* root) {
    int cap = 1024, top = 0, good = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    int* best = malloc(sizeof(int) * cap);
    stack[top] = root;
    best[top++] = INT_MIN;
    while (top > 0) {
        top--;
        struct TreeNode* node = stack[top];
        int b = best[top];
        if (node->val >= b) good++;
        if (node->val > b) b = node->val;
        if (top + 2 > cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            best = realloc(best, sizeof(int) * cap);
        }
        if (node->left) {
            stack[top] = node->left;
            best[top++] = b;
        }
        if (node->right) {
            stack[top] = node->right;
            best[top++] = b;
        }
    }
    free(stack);
    free(best);
    return good;
}
