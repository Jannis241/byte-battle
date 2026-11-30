typedef struct {
    struct TreeNode* node;
    long long low, high; /* exclusive bounds */
} Frame;

bool isSearchTree(struct TreeNode* root) {
    int cap = 1024, top = 0;
    Frame* stack = malloc(sizeof(Frame) * cap);
    stack[top++] = (Frame){root, LLONG_MIN, LLONG_MAX};
    bool ok = true;
    while (top > 0 && ok) {
        Frame f = stack[--top];
        if (!f.node) continue;
        long long v = f.node->val;
        if (v <= f.low || v >= f.high) {
            ok = false;
            break;
        }
        if (top + 2 > cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(Frame) * cap);
        }
        stack[top++] = (Frame){f.node->left, f.low, v};
        stack[top++] = (Frame){f.node->right, v, f.high};
    }
    free(stack);
    return ok;
}
