/* Each word has L patterns (one position replaced by '*'), encoded in base 27.
   Sorting (pattern, word) pairs puts every bucket into one contiguous range. */
typedef struct {
    long long key;
    int word;
} Entry;

static int by_key(const void* a, const void* b) {
    long long x = ((const Entry*)a)->key, y = ((const Entry*)b)->key;
    return (x > y) - (x < y);
}

static long long pattern(const char* w, int len, int star) {
    long long k = 0;
    for (int i = 0; i < len; i++) k = k * 27 + (i == star ? 26 : w[i] - 'a');
    return k;
}

int shortestChain(char* start, char* goal, char** words, int wordsSize) {
    int len = (int)strlen(start);
    int goalIndex = -1;
    for (int i = 0; i < wordsSize; i++)
        if (strcmp(words[i], goal) == 0) goalIndex = i;
    if (goalIndex < 0) return 0;

    int count = wordsSize * len;
    Entry* entries = malloc(sizeof(Entry) * count);
    for (int w = 0; w < wordsSize; w++)
        for (int i = 0; i < len; i++) entries[w * len + i] = (Entry){pattern(words[w], len, i), w};
    qsort(entries, count, sizeof(Entry), by_key);
    char* bucketUsed = calloc(count, 1);
    char* seen = calloc(wordsSize, 1);

    /* queue of word indices; -1 stands for start */
    int* queue = malloc(sizeof(int) * (wordsSize + 1));
    int head = 0, tail = 0, result = 0;
    queue[tail++] = -1;
    for (int length = 2; head < tail && !result; length++) {
        int levelEnd = tail;
        while (head < levelEnd && !result) {
            int cur = queue[head++];
            const char* w = cur < 0 ? start : words[cur];
            for (int i = 0; i < len && !result; i++) {
                long long key = pattern(w, len, i);
                int lo = 0, hi = count;
                while (lo < hi) {
                    int mid = lo + (hi - lo) / 2;
                    if (entries[mid].key < key) lo = mid + 1;
                    else hi = mid;
                }
                if (lo == count || entries[lo].key != key || bucketUsed[lo]) continue;
                bucketUsed[lo] = 1;
                for (int j = lo; j < count && entries[j].key == key; j++) {
                    int v = entries[j].word;
                    if (v == goalIndex) {
                        result = length;
                        break;
                    }
                    if (!seen[v] && strcmp(words[v], start) != 0) {
                        seen[v] = 1;
                        queue[tail++] = v;
                    }
                }
            }
        }
    }
    free(entries);
    free(bucketUsed);
    free(seen);
    free(queue);
    return result;
}
