static int by_value(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** zeroTriples(int* nums, int numsSize, int* returnSize, int** returnColumnSizes) {
    qsort(nums, numsSize, sizeof(int), by_value);
    int cap = 64, count = 0;
    int** out = malloc(sizeof(int*) * cap);
    for (int i = 0; i + 2 < numsSize; i++) {
        int a = nums[i];
        if (a > 0) break;
        if (i > 0 && a == nums[i - 1]) continue;
        int lo = i + 1, hi = numsSize - 1;
        while (lo < hi) {
            int s = a + nums[lo] + nums[hi];
            if (s < 0) lo++;
            else if (s > 0) hi--;
            else {
                if (count == cap) {
                    cap *= 2;
                    out = realloc(out, sizeof(int*) * cap);
                }
                out[count] = malloc(sizeof(int) * 3);
                out[count][0] = a;
                out[count][1] = nums[lo];
                out[count][2] = nums[hi];
                count++;
                lo++;
                while (lo < hi && nums[lo] == nums[lo - 1]) lo++;
                hi--;
            }
        }
    }
    *returnColumnSizes = malloc(sizeof(int) * (count ? count : 1));
    for (int i = 0; i < count; i++) (*returnColumnSizes)[i] = 3;
    *returnSize = count;
    return out;
}
