typedef struct {
    int** combos;
    int* sizes;
    int count, cap;
} Results;

static int cmpInt(const void* a, const void* b) {
    return *(const int*)a - *(const int*)b;
}

static void build(const int* cand, int n, int start, int remaining, int* path, int len, Results* r) {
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
    for (int i = start; i < n && cand[i] <= remaining; i++) { /* sorted: stop at the first too large */
        path[len] = cand[i];
        build(cand, n, i, remaining - cand[i], path, len + 1, r); /* i again: reuse allowed */
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** combinationSum(int* candidates, int candidatesSize, int target, int* returnSize, int** returnColumnSizes) {
    int* cand = malloc(sizeof(int) * candidatesSize);
    memcpy(cand, candidates, sizeof(int) * candidatesSize);
    qsort(cand, candidatesSize, sizeof(int), cmpInt);
    Results r = {malloc(sizeof(int*) * 16), malloc(sizeof(int) * 16), 0, 16};
    int path[64];
    build(cand, candidatesSize, 0, target, path, 0, &r);
    free(cand);
    *returnSize = r.count;
    *returnColumnSizes = r.sizes;
    return r.combos;
}
