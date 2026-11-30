static struct TreeNode* newNode(int val) {
    struct TreeNode* node = malloc(sizeof(struct TreeNode));
    node->val = val;
    node->left = NULL;
    node->right = NULL;
    return node;
}

/* Iterative: the stack holds the path of nodes still waiting for a right child. */
struct TreeNode* buildTree(int* preorder, int preorderSize, int* inorder, int inorderSize) {
    (void)inorderSize;
    struct TreeNode** stack = malloc(sizeof(struct TreeNode*) * preorderSize);
    int top = 0, j = 0;
    struct TreeNode* root = newNode(preorder[0]);
    stack[top++] = root;
    for (int i = 1; i < preorderSize; i++) {
        struct TreeNode* node = newNode(preorder[i]);
        struct TreeNode* parent = stack[top - 1];
        if (parent->val != inorder[j]) {
            parent->left = node;
        } else {
            while (top > 0 && stack[top - 1]->val == inorder[j]) {
                parent = stack[--top];
                j++;
            }
            parent->right = node;
        }
        stack[top++] = node;
    }
    free(stack);
    return root;
}
