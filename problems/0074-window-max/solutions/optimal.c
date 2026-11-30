/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* windowMax(int* nums, int numsSize, int k, int* returnSize) {
    int* window = malloc(sizeof(int) * numsSize); /* deque as an array: [head, tail) */
    int head = 0, tail = 0;
    int* out = malloc(sizeof(int) * (numsSize - k + 1));
    int count = 0;
    for (int i = 0; i < numsSize; i++) {
        while (tail > head && nums[window[tail - 1]] <= nums[i]) tail--;
        window[tail++] = i;
        if (window[head] <= i - k) head++;
        if (i >= k - 1) out[count++] = nums[window[head]];
    }
    free(window);
    *returnSize = count;
    return out;
}
