/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* spiralWalk(int** grid, int gridSize, int* gridColSize, int* returnSize) {
    int m = gridSize, n = gridColSize[0];
    int *out = malloc(sizeof(int) * m * n);
    int k = 0;
    int top = 0, bottom = m - 1, left = 0, right = n - 1;
    while (top <= bottom && left <= right) {
        for (int c = left; c <= right; c++) out[k++] = grid[top][c];
        top++;
        for (int r = top; r <= bottom; r++) out[k++] = grid[r][right];
        right--;
        if (top <= bottom) {
            for (int c = right; c >= left; c--) out[k++] = grid[bottom][c];
            bottom--;
        }
        if (left <= right) {
            for (int r = bottom; r >= top; r--) out[k++] = grid[r][left];
            left++;
        }
    }
    *returnSize = k;
    return out;
}
