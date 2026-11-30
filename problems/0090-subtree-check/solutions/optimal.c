static bool same(struct TreeNode* a, struct TreeNode* b, struct TreeNode*** buf, int* cap) {
    int top = 0;
    (*buf)[top++] = a;
    (*buf)[top++] = b;
    while (top > 0) {
        struct TreeNode* y = (*buf)[--top];
        struct TreeNode* x = (*buf)[--top];
        if (!x && !y) continue;
        if (!x || !y || x->val != y->val) return false;
        if (top + 4 > *cap) {
            *cap *= 2;
            *buf = realloc(*buf, sizeof(struct TreeNode*) * *cap);
        }
        (*buf)[top++] = x->left;
        (*buf)[top++] = y->left;
        (*buf)[top++] = x->right;
        (*buf)[top++] = y->right;
    }
    return true;
}

bool isSubtree(struct TreeNode* root, struct TreeNode* sub) {
    int cap = 1024, pairCap = 1024, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    struct TreeNode** pairs = malloc(sizeof(struct TreeNode*) * pairCap);
    bool found = false;
    stack[top++] = root;
    while (top > 0 && !found) {
        struct TreeNode* node = stack[--top];
        if (node->val == sub->val && same(node, sub, &pairs, &pairCap)) {
            found = true;
            break;
        }
        if (top + 2 > cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
        }
        if (node->left) stack[top++] = node->left;
        if (node->right) stack[top++] = node->right;
    }
    free(stack);
    free(pairs);
    return found;
}
