int* splitLabels(char* s, int* returnSize) {
    int n = (int)strlen(s);
    int last[26] = {0};
    for (int i = 0; i < n; i++) last[s[i] - 'a'] = i;
    int* parts = malloc(sizeof(int) * 26); /* every part owns at least one letter */
    int count = 0, start = 0, end = 0;
    for (int i = 0; i < n; i++) {
        if (last[s[i] - 'a'] > end) end = last[s[i] - 'a']; /* the part must reach this letter's last copy */
        if (i == end) { /* nothing in s[start..i] occurs later */
            parts[count++] = i - start + 1;
            start = i + 1;
        }
    }
    *returnSize = count;
    return parts;
}
