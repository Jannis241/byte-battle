/* open-addressing hash map: prefix sum -> how often it occurred */
typedef struct {
    long long *keys;
    long long *counts;
    char *used;
    size_t mask;
} Table;

static size_t slot(const Table *t, long long key) {
    unsigned long long h = (unsigned long long)key * 0x9E3779B97F4A7C15ULL;
    size_t i = (size_t)(h >> 20) & t->mask;
    while (t->used[i] && t->keys[i] != key) i = (i + 1) & t->mask;
    return i;
}

long long countRanges(int* nums, int numsSize, int k) {
    size_t cap = 1;
    while (cap < (size_t)numsSize * 2 + 2) cap <<= 1;
    Table t = { malloc(cap * sizeof(long long)), malloc(cap * sizeof(long long)), calloc(cap, 1), cap - 1 };
    size_t z = slot(&t, 0);
    t.used[z] = 1;
    t.keys[z] = 0;
    t.counts[z] = 1;
    long long prefix = 0, ranges = 0;
    for (int i = 0; i < numsSize; i++) {
        prefix += nums[i];
        size_t want = slot(&t, prefix - k);
        if (t.used[want]) ranges += t.counts[want];
        size_t s = slot(&t, prefix);
        if (!t.used[s]) {
            t.used[s] = 1;
            t.keys[s] = prefix;
            t.counts[s] = 0;
        }
        t.counts[s]++;
    }
    free(t.keys);
    free(t.counts);
    free(t.used);
    return ranges;
}
