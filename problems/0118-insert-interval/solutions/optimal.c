static int* pair(int a, int b) {
    int* p = malloc(sizeof(int) * 2);
    p[0] = a;
    p[1] = b;
    return p;
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** insertInterval(int** intervals, int intervalsSize, int* intervalsColSize, int* newInterval, int newIntervalSize, int* returnSize, int** returnColumnSizes) {
    (void)intervalsColSize;
    (void)newIntervalSize;
    int** out = malloc(sizeof(int*) * (intervalsSize + 1));
    int n = 0, i = 0, start = newInterval[0], end = newInterval[1];
    while (i < intervalsSize && intervals[i][1] < start) { /* ends before the new interval starts */
        out[n++] = pair(intervals[i][0], intervals[i][1]);
        i++;
    }
    while (i < intervalsSize && intervals[i][0] <= end) { /* overlaps: grow the new interval */
        if (intervals[i][0] < start) start = intervals[i][0];
        if (intervals[i][1] > end) end = intervals[i][1];
        i++;
    }
    out[n++] = pair(start, end);
    for (; i < intervalsSize; i++) out[n++] = pair(intervals[i][0], intervals[i][1]);
    *returnColumnSizes = malloc(sizeof(int) * n);
    for (int k = 0; k < n; k++) (*returnColumnSizes)[k] = 2;
    *returnSize = n;
    return out;
}
