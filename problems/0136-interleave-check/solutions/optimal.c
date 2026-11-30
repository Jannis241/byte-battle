bool isInterleaving(char* a, char* b, char* mixed) {
    int n = (int)strlen(a), m = (int)strlen(b);
    if (n + m != (int)strlen(mixed)) return false;
    /* ok[j]: a[..i) and b[..j) can form mixed[..i + j) (row i, updated in place) */
    bool* ok = malloc(sizeof(bool) * (m + 1));
    ok[0] = true;
    for (int j = 1; j <= m; j++) ok[j] = ok[j - 1] && b[j - 1] == mixed[j - 1];
    for (int i = 1; i <= n; i++) {
        ok[0] = ok[0] && a[i - 1] == mixed[i - 1];
        for (int j = 1; j <= m; j++) {
            char c = mixed[i + j - 1];
            ok[j] = (ok[j] && a[i - 1] == c) || (ok[j - 1] && b[j - 1] == c);
        }
    }
    bool answer = ok[m];
    free(ok);
    return answer;
}
