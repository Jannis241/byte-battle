/* Two binary heaps: low is a max-heap of the smaller half, high a min-heap of the larger half.
 * Both are stored as min-heaps; low holds negated values. */
typedef struct {
    int *low, *high;
    int lowSize, highSize, capacity;
} RunningMedian;

static void mh_push(int* h, int* size, int v) {
    int i = (*size)++;
    while (i > 0 && h[(i - 1) / 2] > v) {
        h[i] = h[(i - 1) / 2];
        i = (i - 1) / 2;
    }
    h[i] = v;
}

static int mh_pop(int* h, int* size) {
    int top = h[0];
    int last = h[--(*size)];
    int i = 0;
    while (1) {
        int c = 2 * i + 1;
        if (c >= *size) break;
        if (c + 1 < *size && h[c + 1] < h[c]) c++;
        if (h[c] >= last) break;
        h[i] = h[c];
        i = c;
    }
    if (*size > 0) h[i] = last;
    return top;
}

RunningMedian* runningMedianCreate(void) {
    RunningMedian* m = malloc(sizeof(RunningMedian));
    m->capacity = 16;
    m->low = malloc(sizeof(int) * m->capacity);
    m->high = malloc(sizeof(int) * m->capacity);
    m->lowSize = m->highSize = 0;
    return m;
}

void runningMedianAdd(RunningMedian* obj, int num) {
    if (obj->lowSize + 1 >= obj->capacity || obj->highSize + 1 >= obj->capacity) {
        obj->capacity *= 2;
        obj->low = realloc(obj->low, sizeof(int) * obj->capacity);
        obj->high = realloc(obj->high, sizeof(int) * obj->capacity);
    }
    mh_push(obj->low, &obj->lowSize, -num);
    mh_push(obj->high, &obj->highSize, -mh_pop(obj->low, &obj->lowSize));
    if (obj->highSize > obj->lowSize) mh_push(obj->low, &obj->lowSize, -mh_pop(obj->high, &obj->highSize));
}

double runningMedianMedian(RunningMedian* obj) {
    double lo = -obj->low[0];
    if (obj->lowSize > obj->highSize) return lo;
    return (lo + obj->high[0]) / 2.0;
}

void runningMedianFree(RunningMedian* obj) {
    free(obj->low);
    free(obj->high);
    free(obj);
}
