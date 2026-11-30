/* Min-heap of (size, right) pairs, ordered by size. */
typedef struct {
    int size, right;
} Item;

static void heapPush(Item* h, int* n, Item x) {
    int i = (*n)++;
    while (i > 0 && h[(i - 1) / 2].size > x.size) {
        h[i] = h[(i - 1) / 2];
        i = (i - 1) / 2;
    }
    h[i] = x;
}

static void heapPop(Item* h, int* n) {
    Item last = h[--*n];
    int i = 0;
    for (;;) {
        int c = 2 * i + 1;
        if (c >= *n) break;
        if (c + 1 < *n && h[c + 1].size < h[c].size) c++;
        if (h[c].size >= last.size) break;
        h[i] = h[c];
        i = c;
    }
    if (*n > 0) h[i] = last;
}

static int byLeft(const void* a, const void* b) {
    int x = (*(int* const*)a)[0], y = (*(int* const*)b)[0];
    return (x > y) - (x < y);
}

static const int* queryValues;
static int byQuery(const void* a, const void* b) {
    int x = queryValues[*(const int*)a], y = queryValues[*(const int*)b];
    return (x > y) - (x < y);
}

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* smallestCovering(int** intervals, int intervalsSize, int* intervalsColSize, int* queries, int queriesSize, int* returnSize) {
    (void)intervalsColSize;
    qsort(intervals, intervalsSize, sizeof(int*), byLeft);
    int* order = malloc(sizeof(int) * queriesSize);
    for (int j = 0; j < queriesSize; j++) order[j] = j;
    queryValues = queries;
    qsort(order, queriesSize, sizeof(int), byQuery);
    int* answer = malloc(sizeof(int) * queriesSize);
    Item* heap = malloc(sizeof(Item) * intervalsSize);
    int heapSize = 0, i = 0;
    for (int k = 0; k < queriesSize; k++) {
        int j = order[k], x = queries[j];
        while (i < intervalsSize && intervals[i][0] <= x) {
            Item item = {intervals[i][1] - intervals[i][0] + 1, intervals[i][1]};
            heapPush(heap, &heapSize, item);
            i++;
        }
        while (heapSize > 0 && heap[0].right < x) heapPop(heap, &heapSize); /* ended before x */
        answer[j] = heapSize > 0 ? heap[0].size : -1;
    }
    free(order);
    free(heap);
    *returnSize = queriesSize;
    return answer;
}
