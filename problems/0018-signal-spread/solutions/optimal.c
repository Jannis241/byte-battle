/* Dijkstra with a binary min-heap of (distance, node) entries. */
typedef struct {
    int dist;
    int node;
} HeapEntry;

static void heap_push(HeapEntry* heap, int* size, HeapEntry e) {
    int i = (*size)++;
    while (i > 0) {
        int parent = (i - 1) / 2;
        if (heap[parent].dist <= e.dist) break;
        heap[i] = heap[parent];
        i = parent;
    }
    heap[i] = e;
}

static HeapEntry heap_pop(HeapEntry* heap, int* size) {
    HeapEntry top = heap[0];
    HeapEntry last = heap[--(*size)];
    int i = 0;
    while (1) {
        int child = 2 * i + 1;
        if (child >= *size) break;
        if (child + 1 < *size && heap[child + 1].dist < heap[child].dist) child++;
        if (heap[child].dist >= last.dist) break;
        heap[i] = heap[child];
        i = child;
    }
    if (*size > 0) heap[i] = last;
    return top;
}

int spreadTime(int n, int** links, int linksSize, int* linksColSize, int source) {
    /* adjacency list in compressed form: edges of node u are start[u] .. start[u+1]-1 */
    int *start = calloc(n + 1, sizeof(int));
    for (int i = 0; i < linksSize; i++) start[links[i][0] + 1]++;
    for (int u = 0; u < n; u++) start[u + 1] += start[u];
    int *fill = malloc(sizeof(int) * (n + 1));
    memcpy(fill, start, sizeof(int) * (n + 1));
    int *to = malloc(sizeof(int) * (linksSize + 1));
    int *time = malloc(sizeof(int) * (linksSize + 1));
    for (int i = 0; i < linksSize; i++) {
        int k = fill[links[i][0]]++;
        to[k] = links[i][1];
        time[k] = links[i][2];
    }

    int *dist = malloc(sizeof(int) * n);
    for (int u = 0; u < n; u++) dist[u] = -1;
    HeapEntry *heap = malloc(sizeof(HeapEntry) * (linksSize + 1));
    int size = 0, reached = 0, longest = 0;
    heap_push(heap, &size, (HeapEntry){0, source});
    while (size > 0) {
        HeapEntry e = heap_pop(heap, &size);
        if (dist[e.node] != -1) continue;
        dist[e.node] = e.dist;
        reached++;
        if (e.dist > longest) longest = e.dist;
        for (int k = start[e.node]; k < start[e.node + 1]; k++) {
            if (dist[to[k]] == -1) heap_push(heap, &size, (HeapEntry){e.dist + time[k], to[k]});
        }
    }
    free(start);
    free(fill);
    free(to);
    free(time);
    free(dist);
    free(heap);
    return reached == n ? longest : -1;
}
