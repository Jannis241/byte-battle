/* A max-heap in an array: the children of i are 2i+1 and 2i+2. */
static void siftDown(int* h, int size, int i) {
    for (;;) {
        int largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < size && h[l] > h[largest]) largest = l;
        if (r < size && h[r] > h[largest]) largest = r;
        if (largest == i) return;
        int t = h[i];
        h[i] = h[largest];
        h[largest] = t;
        i = largest;
    }
}

static void siftUp(int* h, int i) {
    while (i > 0 && h[(i - 1) / 2] < h[i]) {
        int p = (i - 1) / 2, t = h[i];
        h[i] = h[p];
        h[p] = t;
        i = p;
    }
}

static int pop(int* h, int* size) {
    int top = h[0];
    h[0] = h[--*size];
    siftDown(h, *size, 0);
    return top;
}

int lastStone(int* stones, int stonesSize) {
    int* h = malloc(sizeof(int) * stonesSize);
    memcpy(h, stones, sizeof(int) * stonesSize);
    int size = stonesSize;
    for (int i = size / 2 - 1; i >= 0; i--) siftDown(h, size, i); /* heapify in O(n) */
    while (size > 1) {
        int y = pop(h, &size);
        int x = pop(h, &size);
        if (y > x) {
            h[size++] = y - x;
            siftUp(h, size - 1);
        }
    }
    int result = size ? h[0] : 0;
    free(h);
    return result;
}
