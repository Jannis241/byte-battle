/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 */
int** allSubsets(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    int total = 1 << numsSize;
    int **subsets = malloc(sizeof(int*) * total);
    *returnColumnSizes = malloc(sizeof(int) * total);
    for (int mask = 0; mask < total; mask++) {
        int size = 0;
        for (int i = 0; i < numsSize; i++) if (mask & (1 << i)) size++;
        subsets[mask] = malloc(sizeof(int) * (size > 0 ? size : 1));
        (*returnColumnSizes)[mask] = size;
        int k = 0;
        for (int i = 0; i < numsSize; i++) if (mask & (1 << i)) subsets[mask][k++] = nums[i];
    }
    *returnSize = total;
    return subsets;
}
