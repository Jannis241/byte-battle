static int cmp_int(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

bool canFormRuns(int* hand, int handSize, int runLength) {
    if (handSize % runLength != 0) return false;
    qsort(hand, handSize, sizeof(int), cmp_int);
    /* distinct values with their counts, in increasing order */
    long long* vals = malloc(sizeof(long long) * handSize);
    int* cnts = malloc(sizeof(int) * handSize);
    int m = 0;
    for (int i = 0; i < handSize; i++) {
        if (m > 0 && vals[m - 1] == hand[i]) cnts[m - 1]++;
        else { vals[m] = hand[i]; cnts[m] = 1; m++; }
    }
    bool ok = true;
    for (int i = 0; i < m && ok; i++) {
        int c = cnts[i];
        if (c == 0) continue;
        /* the smallest remaining value must start c runs: vals[i], vals[i] + 1, ... */
        for (int j = 0; j < runLength; j++) {
            int at = i + j;
            if (at >= m || vals[at] != vals[i] + j || cnts[at] < c) { ok = false; break; }
            cnts[at] -= c;
        }
    }
    free(vals);
    free(cnts);
    return ok;
}
