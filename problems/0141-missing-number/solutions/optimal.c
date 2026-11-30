int missingNumber(int* nums, int numsSize) {
    int result = numsSize; /* n has no index of its own */
    for (int i = 0; i < numsSize; i++) result ^= i ^ nums[i]; /* present numbers cancel */
    return result;
}
