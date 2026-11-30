/* A small hash set of the words (open addressing). */
static unsigned long hashOf(const char* p, int len) {
    unsigned long h = 1469598103934665603UL;
    for (int i = 0; i < len; i++) h = (h ^ (unsigned char)p[i]) * 1099511628211UL;
    return h;
}

bool wordBreak(char* s, char** words, int wordsSize) {
    int cap = 4096, longest = 0;
    char** table = calloc(cap, sizeof(char*));
    for (int w = 0; w < wordsSize; w++) {
        int len = (int)strlen(words[w]);
        if (len > longest) longest = len;
        unsigned long h = hashOf(words[w], len) & (cap - 1);
        while (table[h]) h = (h + 1) & (cap - 1);
        table[h] = words[w];
    }
    int n = (int)strlen(s);
    bool* ok = calloc(n + 1, sizeof(bool)); /* ok[i]: the first i characters can be split */
    ok[0] = true;
    for (int i = 1; i <= n; i++) {
        for (int j = i - longest < 0 ? 0 : i - longest; j < i && !ok[i]; j++) {
            if (!ok[j]) continue;
            int len = i - j;
            for (unsigned long h = hashOf(s + j, len) & (cap - 1); table[h]; h = (h + 1) & (cap - 1)) {
                if ((int)strlen(table[h]) == len && memcmp(table[h], s + j, len) == 0) {
                    ok[i] = true;
                    break;
                }
            }
        }
    }
    bool result = ok[n];
    free(ok);
    free(table);
    return result;
}
