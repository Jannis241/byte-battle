/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** treeLevels(struct TreeNode* root, int* returnSize, int** returnColumnSizes) {
    *returnSize = 0;
    *returnColumnSizes = NULL;
    if (!root) return NULL;
    /* the queue holds every node once; levels are ranges of it */
    int cap = 1024;
    struct TreeNode** queue = malloc(sizeof(struct TreeNode*) * cap);
    int head = 0, tail = 0, levelCap = 16, levels = 0;
    int** out = malloc(sizeof(int*) * levelCap);
    int* sizes = malloc(sizeof(int) * levelCap);
    queue[tail++] = root;
    while (head < tail) {
        int end = tail;
        if (levels == levelCap) {
            levelCap *= 2;
            out = realloc(out, sizeof(int*) * levelCap);
            sizes = realloc(sizes, sizeof(int) * levelCap);
        }
        out[levels] = malloc(sizeof(int) * (end - head));
        sizes[levels] = end - head;
        for (int k = 0; head < end; head++, k++) {
            struct TreeNode* node = queue[head];
            out[levels][k] = node->val;
            if (tail + 2 > cap) {
                cap *= 2;
                queue = realloc(queue, sizeof(struct TreeNode*) * cap);
            }
            if (node->left) queue[tail++] = node->left;
            if (node->right) queue[tail++] = node->right;
        }
        levels++;
    }
    free(queue);
    *returnSize = levels;
    *returnColumnSizes = sizes;
    return out;
}
