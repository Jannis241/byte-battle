typedef struct {
    int** combos;
    int* sizes;
    int count, cap;
} Results;

static int cmpInt(const void* a, const void* b) {
    return *(const int*)a - *(const int*)b;
}

static void build(const int* c, int n, int start, int remaining, int* path, int len, Results* r) {
    if (remaining == 0) {
        if (r->count == r->cap) {
            r->cap *= 2;
            r->combos = realloc(r->combos, sizeof(int*) * r->cap);
            r->sizes = realloc(r->sizes, sizeof(int) * r->cap);
        }
        r->combos[r->count] = malloc(sizeof(int) * (len ? len : 1));
        memcpy(r->combos[r->count], path, sizeof(int) * len);
        r->sizes[r->count++] = len;
        return;
    }
    for (int i = start; i < n; i++) {
        if (i > start && c[i] == c[i - 1]) continue; /* value already tried at this level */
        if (c[i] > remaining) break;                 /* sorted: the rest is too large */
        path[len] = c[i];
        build(c, n, i + 1, remaining - c[i], path, len + 1, r);
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** combinationSum2(int* candidates, int candidatesSize, int target, int* returnSize, int** returnColumnSizes) {
    int* c = malloc(sizeof(int) * candidatesSize);
    memcpy(c, candidates, sizeof(int) * candidatesSize);
    qsort(c, candidatesSize, sizeof(int), cmpInt);
    Results r = {malloc(sizeof(int*) * 16), malloc(sizeof(int) * 16), 0, 16};
    int path[32];
    build(c, candidatesSize, 0, target, path, 0, &r);
    free(c);
    *returnSize = r.count;
    *returnColumnSizes = r.sizes;
    return r.combos;
}
