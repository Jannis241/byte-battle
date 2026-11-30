/* Max-heap of point indices, ordered by squared distance. */
static void siftDown(int* h, const int* d, int size, int i) {
    for (;;) {
        int largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < size && d[h[l]] > d[h[largest]]) largest = l;
        if (r < size && d[h[r]] > d[h[largest]]) largest = r;
        if (largest == i) return;
        int t = h[i];
        h[i] = h[largest];
        h[largest] = t;
        i = largest;
    }
}

static void siftUp(int* h, const int* d, int i) {
    while (i > 0 && d[h[(i - 1) / 2]] < d[h[i]]) {
        int p = (i - 1) / 2, t = h[i];
        h[i] = h[p];
        h[p] = t;
        i = p;
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** kClosest(int** points, int pointsSize, int* pointsColSize, int k, int* returnSize, int** returnColumnSizes) {
    (void)pointsColSize;
    int* d = malloc(sizeof(int) * pointsSize);
    int* heap = malloc(sizeof(int) * k);
    int size = 0;
    for (int i = 0; i < pointsSize; i++) {
        d[i] = points[i][0] * points[i][0] + points[i][1] * points[i][1];
        if (size < k) {
            heap[size++] = i;
            siftUp(heap, d, size - 1);
        } else if (d[i] < d[heap[0]]) {
            heap[0] = i;
            siftDown(heap, d, size, 0);
        }
    }
    int** out = malloc(sizeof(int*) * k);
    *returnColumnSizes = malloc(sizeof(int) * k);
    for (int j = 0; j < size; j++) {
        out[j] = malloc(sizeof(int) * 2);
        out[j][0] = points[heap[j]][0];
        out[j][1] = points[heap[j]][1];
        (*returnColumnSizes)[j] = 2;
    }
    free(d);
    free(heap);
    *returnSize = size;
    return out;
}
