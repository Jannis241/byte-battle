static int line(const int* houses, int n) {
    int take = 0, skip = 0; /* best with the previous house taken / not taken */
    for (int i = 0; i < n; i++) {
        int nextTake = skip + houses[i];
        if (take > skip) skip = take;
        take = nextTake;
    }
    return take > skip ? take : skip;
}

int robCircle(int* nums, int numsSize) {
    if (numsSize == 1) return nums[0];
    int a = line(nums + 1, numsSize - 1); /* skip the first house */
    int b = line(nums, numsSize - 1);     /* skip the last house */
    return a > b ? a : b;
}
