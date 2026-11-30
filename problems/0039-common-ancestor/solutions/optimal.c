/* Iterative traversal records every node with its parent; children come after their
   parent, so walking the list backwards adds each subtree's count to its parent. */
int commonAncestor(struct TreeNode* root, int p, int q) {
    int cap = 1024, n = 0, top = 0;
    struct TreeNode** nodes = malloc(sizeof(struct TreeNode*) * cap);
    int* parent = malloc(sizeof(int) * cap);
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * cap);
    int* stackParent = malloc(sizeof(int) * cap);
    stack[top] = root;
    stackParent[top++] = -1;
    while (top > 0) {
        top--;
        struct TreeNode* node = stack[top];
        int par = stackParent[top];
        if (n == cap || top + 2 >= cap) {
            cap *= 2;
            nodes = realloc(nodes, sizeof(struct TreeNode*) * cap);
            parent = realloc(parent, sizeof(int) * cap);
            stack = realloc(stack, sizeof(struct TreeNode*) * cap);
            stackParent = realloc(stackParent, sizeof(int) * cap);
        }
        int idx = n++;
        nodes[idx] = node;
        parent[idx] = par;
        if (node->left) {
            stack[top] = node->left;
            stackParent[top++] = idx;
        }
        if (node->right) {
            stack[top] = node->right;
            stackParent[top++] = idx;
        }
    }
    int* count = calloc(n, sizeof(int));
    int answer = root->val;
    for (int i = n - 1; i >= 0; i--) {
        count[i] += (nodes[i]->val == p) + (nodes[i]->val == q);
        if (count[i] == 2) {
            answer = nodes[i]->val;
            break;
        }
        if (parent[i] >= 0) count[parent[i]] += count[i];
    }
    free(nodes);
    free(parent);
    free(stack);
    free(stackParent);
    free(count);
    return answer;
}
