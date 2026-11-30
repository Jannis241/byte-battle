int hiddenCopies(char* s, char* t) {
    int m = (int)strlen(t);
    /* ways[j]: ways to find t[..j) in the part of s seen so far.
       Unsigned wrap-around: counts for prefixes of t may overflow, the final answer fits. */
    unsigned long long* ways = calloc(m + 1, sizeof(unsigned long long));
    ways[0] = 1;
    for (int i = 0; s[i]; i++)
        for (int j = m; j >= 1; j--) /* right to left: ways[j - 1] is still the old row */
            if (s[i] == t[j - 1]) ways[j] += ways[j - 1];
    int answer = (int)ways[m];
    free(ways);
    return answer;
}
