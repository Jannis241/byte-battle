static int by_value(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

/* C has no hash set: sort, then count runs of +1 steps (duplicates do not break a run). */
int longestStreak(int* nums, int numsSize) {
    if (numsSize == 0) return 0;
    int* v = malloc(sizeof(int) * numsSize);
    memcpy(v, nums, sizeof(int) * numsSize);
    qsort(v, numsSize, sizeof(int), by_value);
    int best = 1, run = 1;
    for (int i = 1; i < numsSize; i++) {
        if (v[i] == v[i - 1]) continue;
        if ((long long)v[i] == (long long)v[i - 1] + 1) run++;
        else run = 1;
        if (run > best) best = run;
    }
    free(v);
    return best;
}
