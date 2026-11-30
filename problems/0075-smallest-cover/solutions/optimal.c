char* smallestCover(char* s, char* t) {
    int need[128] = {0};
    int missing = 0;
    for (int i = 0; t[i]; i++, missing++) need[(unsigned char)t[i]]++;
    int n = (int)strlen(s);
    int bestStart = 0, bestLen = n + 1, left = 0;
    for (int right = 0; right < n; right++) {
        int c = (unsigned char)s[right];
        if (need[c] > 0) missing--;
        need[c]--;
        while (missing == 0) {
            if (right - left + 1 < bestLen) {
                bestStart = left;
                bestLen = right - left + 1;
            }
            int out = (unsigned char)s[left++];
            if (++need[out] > 0) missing++;
        }
    }
    if (bestLen > n) bestLen = 0;
    char* result = malloc(bestLen + 1);
    memcpy(result, s + bestStart, bestLen);
    result[bestLen] = '\0';
    return result;
}
