int signWays(int* nums, int numsSize, int target) {
    int total = 0;
    for (int i = 0; i < numsSize; i++) total += nums[i];
    if (abs(target) > total || (total + target) % 2 != 0) return 0;
    int p = (total + target) / 2; /* the numbers with a plus sign must add up to p */
    int* ways = calloc(p + 1, sizeof(int));
    ways[0] = 1;
    for (int i = 0; i < numsSize; i++)
        for (int s = p; s >= nums[i]; s--) ways[s] += ways[s - nums[i]]; /* downwards: each number once */
    int answer = ways[p];
    free(ways);
    return answer;
}
