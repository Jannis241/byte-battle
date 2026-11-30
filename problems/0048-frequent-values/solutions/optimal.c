/* Values lie in [-10^4, 10^4]: a plain array counts them, then counting sort by frequency. */
#define OFFSET 10000
#define RANGE 20001

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* topFrequent(int* nums, int numsSize, int k, int* returnSize) {
    int* count = calloc(RANGE, sizeof(int));
    for (int i = 0; i < numsSize; i++) count[nums[i] + OFFSET]++;
    /* perCount[f] = how many values occur exactly f times */
    int* perCount = calloc(numsSize + 2, sizeof(int));
    for (int v = 0; v < RANGE; v++)
        if (count[v]) perCount[count[v]]++;
    /* pos[f] = where the values with frequency f start in `order` (highest frequency first) */
    int* pos = calloc(numsSize + 2, sizeof(int));
    for (int f = numsSize - 1; f >= 1; f--) pos[f] = pos[f + 1] + perCount[f + 1];
    int* order = malloc(sizeof(int) * RANGE);
    for (int v = 0; v < RANGE; v++)
        if (count[v]) order[pos[count[v]]++] = v - OFFSET;
    int* result = malloc(sizeof(int) * k);
    for (int i = 0; i < k; i++) result[i] = order[i];
    free(count);
    free(perCount);
    free(pos);
    free(order);
    *returnSize = k;
    return result;
}
