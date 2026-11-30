bool canFinish(int n, int** prerequisites, int prerequisitesSize, int* prerequisitesColSize) {
    (void)prerequisitesColSize;
    /* adjacency lists in one array (CSR): unlocks of course c are adj[start[c] .. start[c + 1]) */
    int* needs = calloc(n, sizeof(int));
    int* start = calloc(n + 1, sizeof(int));
    int* adj = malloc(sizeof(int) * (prerequisitesSize ? prerequisitesSize : 1));
    for (int i = 0; i < prerequisitesSize; i++) {
        needs[prerequisites[i][0]]++;
        start[prerequisites[i][1] + 1]++;
    }
    for (int c = 0; c < n; c++) start[c + 1] += start[c];
    int* fill = malloc(sizeof(int) * n);
    memcpy(fill, start, sizeof(int) * n);
    for (int i = 0; i < prerequisitesSize; i++) adj[fill[prerequisites[i][1]]++] = prerequisites[i][0];
    int* queue = malloc(sizeof(int) * n);
    int head = 0, tail = 0;
    for (int c = 0; c < n; c++)
        if (needs[c] == 0) queue[tail++] = c;
    while (head < tail) {
        int c = queue[head++];
        for (int k = start[c]; k < start[c + 1]; k++)
            if (--needs[adj[k]] == 0) queue[tail++] = adj[k];
    }
    bool all = tail == n; /* courses on a cycle never become ready */
    free(needs);
    free(start);
    free(adj);
    free(fill);
    free(queue);
    return all;
}
