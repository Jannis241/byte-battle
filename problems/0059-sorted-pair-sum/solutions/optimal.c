/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* sortedPairSum(int* nums, int numsSize, int target, int* returnSize) {
    int* out = malloc(sizeof(int) * 2);
    int left = 0, right = numsSize - 1;
    *returnSize = 0;
    while (left < right) {
        long long s = (long long)nums[left] + nums[right];
        if (s == target) {
            out[0] = left;
            out[1] = right;
            *returnSize = 2;
            break;
        }
        if (s < target) left++;
        else right--;
    }
    return out;
}
