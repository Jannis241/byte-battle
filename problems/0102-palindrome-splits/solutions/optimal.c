typedef struct {
    const char* s;
    int n;
    bool pal[16][16];
    int cuts[17]; /* start positions of the pieces in the current split */
    char*** splits;
    int* sizes;
    int count, cap;
} Splitter;

static void record(Splitter* p, int pieces) {
    if (p->count == p->cap) {
        p->cap *= 2;
        p->splits = realloc(p->splits, sizeof(char**) * p->cap);
        p->sizes = realloc(p->sizes, sizeof(int) * p->cap);
    }
    char** split = malloc(sizeof(char*) * pieces);
    for (int k = 0; k < pieces; k++) {
        int from = p->cuts[k], to = p->cuts[k + 1];
        split[k] = malloc(to - from + 1);
        memcpy(split[k], p->s + from, to - from);
        split[k][to - from] = '\0';
    }
    p->splits[p->count] = split;
    p->sizes[p->count++] = pieces;
}

static void build(Splitter* p, int start, int pieces) {
    if (start == p->n) {
        record(p, pieces);
        return;
    }
    for (int end = start; end < p->n; end++) {
        if (p->pal[start][end]) {
            p->cuts[pieces + 1] = end + 1;
            build(p, end + 1, pieces + 1);
        }
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
char*** partition(char* s, int* returnSize, int** returnColumnSizes) {
    Splitter* p = calloc(1, sizeof(Splitter));
    p->s = s;
    p->n = (int)strlen(s);
    for (int i = p->n - 1; i >= 0; i--)
        for (int j = i; j < p->n; j++) p->pal[i][j] = s[i] == s[j] && (j - i < 2 || p->pal[i + 1][j - 1]);
    p->cap = 64;
    p->splits = malloc(sizeof(char**) * p->cap);
    p->sizes = malloc(sizeof(int) * p->cap);
    p->cuts[0] = 0;
    build(p, 0, 0);
    char*** out = p->splits;
    *returnColumnSizes = p->sizes;
    *returnSize = p->count;
    free(p);
    return out;
}
