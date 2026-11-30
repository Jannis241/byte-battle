int kthSmallest(struct TreeNode* root, int k) {
    int cap = 1024, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    struct TreeNode* node = root;
    int answer = 0;
    for (;;) {
        while (node) {
            if (top == cap) {
                cap *= 2;
                stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            }
            stack[top++] = node;
            node = node->left;
        }
        node = stack[--top];
        if (--k == 0) {
            answer = node->val;
            break;
        }
        node = node->right;
    }
    free(stack);
    return answer;
}
