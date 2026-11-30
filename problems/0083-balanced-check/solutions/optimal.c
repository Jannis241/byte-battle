/* Iterative: record nodes in pre-order with their parent; walking backwards, children come first. */
bool isBalanced(struct TreeNode* root) {
    if (!root) return true;
    int cap = 1024, n = 0, top = 0;
    struct TreeNode** nodes = malloc(sizeof(struct TreeNode*) * cap);
    int* parent = malloc(sizeof(int) * cap);
    char* isLeft = malloc(cap);
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    int* stackParent = malloc(sizeof(int) * cap);
    char* stackLeft = malloc(cap);
    stack[top] = root;
    stackParent[top] = -1;
    stackLeft[top++] = 0;
    while (top > 0) {
        top--;
        if (n + 1 >= cap || top + 3 >= cap) {
            cap *= 2;
            nodes = realloc(nodes, sizeof(struct TreeNode*) * cap);
            parent = realloc(parent, sizeof(int) * cap);
            isLeft = realloc(isLeft, cap);
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            stackParent = realloc(stackParent, sizeof(int) * cap);
            stackLeft = realloc(stackLeft, cap);
        }
        struct TreeNode* node = stack[top];
        int idx = n++;
        nodes[idx] = node;
        parent[idx] = stackParent[top];
        isLeft[idx] = stackLeft[top];
        if (node->left) {
            stack[top] = node->left;
            stackParent[top] = idx;
            stackLeft[top++] = 1;
        }
        if (node->right) {
            stack[top] = node->right;
            stackParent[top] = idx;
            stackLeft[top++] = 0;
        }
    }
    int* lh = calloc(n, sizeof(int));
    int* rh = calloc(n, sizeof(int));
    bool ok = true;
    for (int i = n - 1; i >= 0 && ok; i--) {
        if (abs(lh[i] - rh[i]) > 1) ok = false;
        int h = 1 + (lh[i] > rh[i] ? lh[i] : rh[i]);
        if (parent[i] >= 0) {
            if (isLeft[i]) lh[parent[i]] = h;
            else rh[parent[i]] = h;
        }
    }
    free(nodes);
    free(parent);
    free(isLeft);
    free(stack);
    free(stackParent);
    free(stackLeft);
    free(lh);
    free(rh);
    return ok;
}
