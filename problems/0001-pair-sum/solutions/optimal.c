static int *sort_values;

static int by_value(const void *a, const void *b) {
    int x = sort_values[*(const int *)a];
    int y = sort_values[*(const int *)b];
    return (x > y) - (x < y);
}

int* pairSum(int* nums, int numsSize, int target, int* returnSize) {
    int *order = malloc(sizeof(int) * numsSize);
    for (int i = 0; i < numsSize; i++) order[i] = i;
    sort_values = nums;
    qsort(order, numsSize, sizeof(int), by_value);

    int *result = malloc(sizeof(int) * 2);
    *returnSize = 0;
    int lo = 0, hi = numsSize - 1;
    while (lo < hi) {
        long long sum = (long long)nums[order[lo]] + nums[order[hi]];
        if (sum == target) {
            int a = order[lo], b = order[hi];
            result[0] = a < b ? a : b;
            result[1] = a < b ? b : a;
            *returnSize = 2;
            break;
        }
        if (sum < target) lo++;
        else hi--;
    }
    free(order);
    return result;
}
