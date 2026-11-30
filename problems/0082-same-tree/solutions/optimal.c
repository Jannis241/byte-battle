bool sameTree(struct TreeNode* a, struct TreeNode* b) {
    int cap = 1024, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap * 2);
    stack[top++] = a;
    stack[top++] = b;
    bool same = true;
    while (top > 0 && same) {
        struct TreeNode* y = stack[--top];
        struct TreeNode* x = stack[--top];
        if (!x && !y) continue;
        if (!x || !y || x->val != y->val) {
            same = false;
            break;
        }
        if (top + 4 > cap * 2) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap * 2);
        }
        stack[top++] = x->left;
        stack[top++] = y->left;
        stack[top++] = x->right;
        stack[top++] = y->right;
    }
    free(stack);
    return same;
}
