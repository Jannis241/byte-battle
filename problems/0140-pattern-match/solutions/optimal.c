static bool fits(char c, char x) { return x == '.' || x == c; }

bool matchesPattern(char* s, char* p) {
    int n = (int)strlen(s), m = (int)strlen(p);
    /* match[i * (m + 1) + j]: s[..i) matches p[..j) */
    bool* match = calloc((size_t)(n + 1) * (m + 1), sizeof(bool));
#define M(i, j) match[(i) * (m + 1) + (j)]
    M(0, 0) = true;
    for (int j = 2; j <= m; j++) M(0, j) = p[j - 1] == '*' && M(0, j - 2); /* x*y*... can match "" */
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (p[j - 1] == '*') /* the unit matches nothing, or one more letter */
                M(i, j) = M(i, j - 2) || (fits(s[i - 1], p[j - 2]) && M(i - 1, j));
            else
                M(i, j) = fits(s[i - 1], p[j - 1]) && M(i - 1, j - 1);
        }
    bool answer = M(n, m);
#undef M
    free(match);
    return answer;
}
