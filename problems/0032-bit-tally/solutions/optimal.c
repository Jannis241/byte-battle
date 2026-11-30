/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* bitTally(int n, int* returnSize) {
    int *tally = malloc(sizeof(int) * (n + 1));
    tally[0] = 0;
    for (int x = 1; x <= n; x++) tally[x] = tally[x >> 1] + (x & 1);
    *returnSize = n + 1;
    return tally;
}
