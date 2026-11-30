char* alienOrder(char** words, int wordsSize) {
    bool present[26] = {false};
    bool edge[26][26] = {{false}}; /* edge[a][b]: a comes before b */
    char* order = calloc(27, 1);
    for (int w = 0; w < wordsSize; w++)
        for (int i = 0; words[w][i]; i++) present[words[w][i] - 'a'] = true;
    for (int w = 0; w + 1 < wordsSize; w++) {
        const char* a = words[w];
        const char* b = words[w + 1];
        int i = 0;
        while (a[i] && b[i] && a[i] == b[i]) i++;
        if (a[i] && b[i]) edge[a[i] - 'a'][b[i] - 'a'] = true; /* the first difference decides */
        else if (a[i]) return order;                          /* word before its own prefix: "" */
    }
    int indegree[26] = {0};
    for (int a = 0; a < 26; a++)
        for (int b = 0; b < 26; b++)
            if (edge[a][b]) indegree[b]++;
    int queue[26], head = 0, tail = 0, total = 0, len = 0;
    for (int c = 0; c < 26; c++) {
        if (!present[c]) continue;
        total++;
        if (indegree[c] == 0) queue[tail++] = c;
    }
    while (head < tail) { /* Kahn's algorithm */
        int c = queue[head++];
        order[len++] = (char)('a' + c);
        for (int d = 0; d < 26; d++)
            if (edge[c][d] && --indegree[d] == 0) queue[tail++] = d;
    }
    if (len != total) order[0] = '\0'; /* leftovers lie on a cycle */
    return order;
}
