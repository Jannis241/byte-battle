int treeHeight(struct TreeNode* root) {
    if (!root) return 0;
    int left = treeHeight(root->left);
    int right = treeHeight(root->right);
    return 1 + (left > right ? left : right);
}
