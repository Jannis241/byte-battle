/* Iterative post-order via a pre-order list with parent links (walked backwards). */
int diameter(struct TreeNode* root) {
    int cap = 1024, n = 0, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    int* stackParent = malloc(sizeof(int) * cap);
    char* stackLeft = malloc(cap);
    int* parent = malloc(sizeof(int) * cap);
    char* isLeft = malloc(cap);
    stack[top] = root;
    stackParent[top] = -1;
    stackLeft[top++] = 0;
    while (top > 0) {
        top--;
        if (n + 1 >= cap || top + 3 >= cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            stackParent = realloc(stackParent, sizeof(int) * cap);
            stackLeft = realloc(stackLeft, cap);
            parent = realloc(parent, sizeof(int) * cap);
            isLeft = realloc(isLeft, cap);
        }
        struct TreeNode* node = stack[top];
        int idx = n++;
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
    int best = 0;
    for (int i = n - 1; i >= 0; i--) {
        if (lh[i] + rh[i] > best) best = lh[i] + rh[i];
        int d = 1 + (lh[i] > rh[i] ? lh[i] : rh[i]);
        if (parent[i] >= 0) {
            if (isLeft[i]) lh[parent[i]] = d;
            else rh[parent[i]] = d;
        }
    }
    free(stack);
    free(stackParent);
    free(stackLeft);
    free(parent);
    free(isLeft);
    free(lh);
    free(rh);
    return best;
}
