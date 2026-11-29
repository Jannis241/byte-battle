static int by_start(const void* a, const void* b) {
    const int* x = *(int* const*)a;
    const int* y = *(int* const*)b;
    return (x[0] > y[0]) - (x[0] < y[0]);
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 */
int** mergeIntervals(int** intervals, int intervalsSize, int* intervalsColSize, int* returnSize, int** returnColumnSizes) {
    qsort(intervals, intervalsSize, sizeof(int*), by_start);
    int** merged = malloc(sizeof(int*) * intervalsSize);
    int count = 0;
    for (int i = 0; i < intervalsSize; i++) {
        int start = intervals[i][0], end = intervals[i][1];
        if (count > 0 && start <= merged[count - 1][1]) {
            if (end > merged[count - 1][1]) merged[count - 1][1] = end;
        } else {
            merged[count] = malloc(sizeof(int) * 2);
            merged[count][0] = start;
            merged[count][1] = end;
            count++;
        }
    }
    *returnSize = count;
    *returnColumnSizes = malloc(sizeof(int) * (count > 0 ? count : 1));
    for (int i = 0; i < count; i++) (*returnColumnSizes)[i] = 2;
    return merged;
}
