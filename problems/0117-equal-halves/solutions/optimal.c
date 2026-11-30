bool canPartition(int* nums, int numsSize) {
    int total = 0;
    for (int i = 0; i < numsSize; i++) total += nums[i];
    if (total % 2) return false;
    int target = total / 2;
    bool* reachable = calloc(target + 1, sizeof(bool)); /* some subset sums to t */
    reachable[0] = true;
    for (int i = 0; i < numsSize; i++)
        for (int t = target; t >= nums[i]; t--) /* downwards: each number used at most once */
            if (reachable[t - nums[i]]) reachable[t] = true;
    bool result = reachable[target];
    free(reachable);
    return result;
}
