int commonThread(char* a, char* b) {
    int m = (int)strlen(a), n = (int)strlen(b);
    int *prev = calloc(n + 1, sizeof(int));
    int *cur = calloc(n + 1, sizeof(int));
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            if (a[i - 1] == b[j - 1]) cur[j] = prev[j - 1] + 1;
            else cur[j] = cur[j - 1] > prev[j] ? cur[j - 1] : prev[j];
        }
        int *t = prev;
        prev = cur;
        cur = t;
    }
    int result = prev[n];
    free(prev);
    free(cur);
    return result;
}
