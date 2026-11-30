/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* productOfOthers(int* nums, int numsSize, int* returnSize) {
    int* answer = malloc(sizeof(int) * numsSize);
    long long left = 1, right = 1;
    for (int i = 0; i < numsSize; i++) {
        answer[i] = (int)left;
        left *= nums[i];
    }
    for (int i = numsSize - 1; i >= 0; i--) {
        answer[i] = (int)(answer[i] * right);
        right *= nums[i];
    }
    *returnSize = numsSize;
    return answer;
}
