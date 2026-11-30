struct TreeNode* mirror(struct TreeNode* root) {
    int cap = 1024, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    if (root) stack[top++] = root;
    while (top > 0) {
        struct TreeNode* node = stack[--top];
        struct TreeNode* t = node->left;
        node->left = node->right;
        node->right = t;
        if (top + 2 > cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
        }
        if (node->left) stack[top++] = node->left;
        if (node->right) stack[top++] = node->right;
    }
    free(stack);
    return root;
}
