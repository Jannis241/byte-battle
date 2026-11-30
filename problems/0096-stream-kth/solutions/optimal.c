/* A min-heap holding the k largest values seen so far; its top is the answer. */
typedef struct {
    int* heap;
    int size;
    int k;
} KthLargest;

static void siftUp(int* h, int i) {
    while (i > 0 && h[(i - 1) / 2] > h[i]) {
        int p = (i - 1) / 2, t = h[i];
        h[i] = h[p];
        h[p] = t;
        i = p;
    }
}

static void siftDown(int* h, int size, int i) {
    for (;;) {
        int smallest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < size && h[l] < h[smallest]) smallest = l;
        if (r < size && h[r] < h[smallest]) smallest = r;
        if (smallest == i) return;
        int t = h[i];
        h[i] = h[smallest];
        h[smallest] = t;
        i = smallest;
    }
}

static void push(KthLargest* s, int val) {
    if (s->size < s->k) {
        s->heap[s->size++] = val;
        siftUp(s->heap, s->size - 1);
    } else if (val > s->heap[0]) {
        /* push and pop the minimum in one step: replace the top */
        s->heap[0] = val;
        siftDown(s->heap, s->size, 0);
    }
}

KthLargest* kthLargestCreate(int k, int* nums, int numsSize) {
    KthLargest* s = malloc(sizeof(KthLargest));
    s->heap = malloc(sizeof(int) * k);
    s->size = 0;
    s->k = k;
    for (int i = 0; i < numsSize; i++) push(s, nums[i]);
    return s;
}

int kthLargestAdd(KthLargest* obj, int val) {
    push(obj, val);
    return obj->heap[0];
}

void kthLargestFree(KthLargest* obj) {
    free(obj->heap);
    free(obj);
}
