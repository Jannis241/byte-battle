/* Swap-based backtracking: positions 0..k-1 are fixed, the rest is still free. */
static void place(int* a, int n, int k, int** out, int* count) {
    if (k == n) {
        out[*count] = malloc(sizeof(int) * n);
        memcpy(out[*count], a, sizeof(int) * n);
        (*count)++;
        return;
    }
    for (int i = k; i < n; i++) {
        int t = a[k]; a[k] = a[i]; a[i] = t;
        place(a, n, k + 1, out, count);
        t = a[k]; a[k] = a[i]; a[i] = t;
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** allOrderings(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    int total = 1;
    for (int i = 2; i <= numsSize; i++) total *= i;
    int** out = malloc(sizeof(int*) * total);
    int count = 0;
    place(nums, numsSize, 0, out, &count);
    *returnColumnSizes = malloc(sizeof(int) * total);
    for (int i = 0; i < total; i++) (*returnColumnSizes)[i] = numsSize;
    *returnSize = total;
    return out;
}
