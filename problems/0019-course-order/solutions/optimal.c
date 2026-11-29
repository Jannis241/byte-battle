/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* courseOrder(int n, int** prerequisites, int prerequisitesSize, int* prerequisitesColSize, int* returnSize) {
    /* dependents of course c: dep[start[c] .. start[c+1]-1] */
    int *start = calloc(n + 1, sizeof(int));
    int *indegree = calloc(n, sizeof(int));
    for (int i = 0; i < prerequisitesSize; i++) {
        start[prerequisites[i][1] + 1]++;
        indegree[prerequisites[i][0]]++;
    }
    for (int c = 0; c < n; c++) start[c + 1] += start[c];
    int *fill = malloc(sizeof(int) * (n + 1));
    memcpy(fill, start, sizeof(int) * (n + 1));
    int *dep = malloc(sizeof(int) * (prerequisitesSize + 1));
    for (int i = 0; i < prerequisitesSize; i++) dep[fill[prerequisites[i][1]]++] = prerequisites[i][0];

    int *order = malloc(sizeof(int) * n); /* doubles as the queue */
    int head = 0, tail = 0;
    for (int c = 0; c < n; c++) if (indegree[c] == 0) order[tail++] = c;
    while (head < tail) {
        int c = order[head++];
        for (int k = start[c]; k < start[c + 1]; k++) {
            if (--indegree[dep[k]] == 0) order[tail++] = dep[k];
        }
    }
    free(start);
    free(indegree);
    free(fill);
    free(dep);
    *returnSize = tail == n ? n : 0;
    return order;
}
