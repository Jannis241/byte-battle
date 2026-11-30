/* Iterative post-order: record nodes in pre-order with their parent, then walk backwards. */
int maxPathSum(struct TreeNode* root) {
    int cap = 1024, n = 0, top = 0;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    int* stackParent = malloc(sizeof(int) * cap);
    int* val = malloc(sizeof(int) * cap);
    int* parent = malloc(sizeof(int) * cap);
    stack[top] = root;
    stackParent[top++] = -1;
    while (top > 0) {
        top--;
        if (n + 1 >= cap || top + 3 >= cap) {
            cap *= 2;
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            stackParent = realloc(stackParent, sizeof(int) * cap);
            val = realloc(val, sizeof(int) * cap);
            parent = realloc(parent, sizeof(int) * cap);
        }
        struct TreeNode* node = stack[top];
        int idx = n++;
        val[idx] = node->val;
        parent[idx] = stackParent[top];
        if (node->left) {
            stack[top] = node->left;
            stackParent[top++] = idx;
        }
        if (node->right) {
            stack[top] = node->right;
            stackParent[top++] = idx;
        }
    }
    int* sumChildren = calloc(n, sizeof(int)); /* sum of the non-negative child gains */
    int* bestChild = calloc(n, sizeof(int));   /* the larger non-negative child gain */
    int best = INT_MIN;
    for (int i = n - 1; i >= 0; i--) {
        int through = val[i] + sumChildren[i];
        if (through > best) best = through;
        int gain = val[i] + bestChild[i];
        if (gain < 0) gain = 0;
        int p = parent[i];
        if (p >= 0) {
            sumChildren[p] += gain;
            if (gain > bestChild[p]) bestChild[p] = gain;
        }
    }
    free(stack);
    free(stackParent);
    free(val);
    free(parent);
    free(sumChildren);
    free(bestChild);
    return best;
}
