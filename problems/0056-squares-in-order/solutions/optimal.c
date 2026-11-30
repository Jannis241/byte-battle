/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* sortedSquares(int* nums, int numsSize, int* returnSize) {
    int* out = malloc(sizeof(int) * numsSize);
    int left = 0, right = numsSize - 1;
    for (int k = numsSize - 1; k >= 0; k--) {
        if (abs(nums[left]) > abs(nums[right])) {
            out[k] = nums[left] * nums[left];
            left++;
        } else {
            out[k] = nums[right] * nums[right];
            right--;
        }
    }
    *returnSize = numsSize;
    return out;
}
