/* A binary min-heap of (time, cell) pairs. */
typedef struct { int t, cell; } Entry;
static Entry* heap;
static int heapSize;

static void push(int t, int cell) {
    int i = heapSize++;
    while (i > 0 && heap[(i - 1) / 2].t > t) {
        heap[i] = heap[(i - 1) / 2];
        i = (i - 1) / 2;
    }
    heap[i].t = t;
    heap[i].cell = cell;
}

static Entry pop(void) {
    Entry top = heap[0], last = heap[--heapSize];
    int i = 0;
    for (;;) {
        int child = 2 * i + 1;
        if (child >= heapSize) break;
        if (child + 1 < heapSize && heap[child + 1].t < heap[child].t) child++;
        if (heap[child].t >= last.t) break;
        heap[i] = heap[child];
        i = child;
    }
    heap[i] = last;
    return top;
}

int swimTime(int** grid, int gridSize, int* gridColSize) {
    int n = gridSize;
    heap = malloc(sizeof(Entry) * n * n);
    heapSize = 0;
    bool* seen = calloc(n * n, sizeof(bool));
    const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    push(grid[0][0], 0);
    seen[0] = true;
    int answer = -1;
    while (heapSize > 0) {
        Entry e = pop();
        int r = e.cell / n, c = e.cell % n;
        if (r == n - 1 && c == n - 1) { answer = e.t; break; }
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= n || nc < 0 || nc >= n || seen[nr * n + nc]) continue;
            seen[nr * n + nc] = true;
            int t = grid[nr][nc] > e.t ? grid[nr][nc] : e.t; /* max, not + */
            push(t, nr * n + nc);
        }
    }
    free(heap);
    free(seen);
    return answer;
}
