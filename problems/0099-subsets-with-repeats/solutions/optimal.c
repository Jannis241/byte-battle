typedef struct {
    int** sets;
    int* sizes;
    int count;
} Results;

static int cmpInt(const void* a, const void* b) {
    return *(const int*)a - *(const int*)b;
}

static void build(const int* nums, int n, int start, int* path, int len, Results* r) {
    r->sets[r->count] = malloc(sizeof(int) * (len ? len : 1));
    memcpy(r->sets[r->count], path, sizeof(int) * len);
    r->sizes[r->count++] = len;
    for (int i = start; i < n; i++) {
        if (i > start && nums[i] == nums[i - 1]) continue; /* value already tried at this level */
        path[len] = nums[i];
        build(nums, n, i + 1, path, len + 1, r);
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** subsetsWithDup(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    int* sorted = malloc(sizeof(int) * numsSize);
    memcpy(sorted, nums, sizeof(int) * numsSize);
    qsort(sorted, numsSize, sizeof(int), cmpInt);
    int most = 1 << numsSize; /* at most 2^n subsets */
    Results r = {malloc(sizeof(int*) * most), malloc(sizeof(int) * most), 0};
    int path[16];
    build(sorted, numsSize, 0, path, 0, &r);
    free(sorted);
    *returnSize = r.count;
    *returnColumnSizes = r.sizes;
    return r.sets;
}
