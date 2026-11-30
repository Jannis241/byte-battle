/* Airport codes are three letters, so each one maps to a number below 26³. */
#define CODES (26 * 26 * 26)

static int code(const char* s) { return ((s[0] - 'A') * 26 + (s[1] - 'A')) * 26 + (s[2] - 'A'); }

static int byFromThenTo(const void* a, const void* b) {
    const int* x = a;
    const int* y = b;
    if (x[0] != y[0]) return x[0] - y[0];
    return x[1] - y[1];
}

char** tripRoute(char*** tickets, int ticketsSize, int* ticketsColSize, int* returnSize) {
    int m = ticketsSize;
    int* edges = malloc(sizeof(int) * 2 * m); /* (from, to) pairs, sorted */
    for (int i = 0; i < m; i++) {
        edges[2 * i] = code(tickets[i][0]);
        edges[2 * i + 1] = code(tickets[i][1]);
    }
    qsort(edges, m, sizeof(int) * 2, byFromThenTo);
    /* next[a]: index of a's smallest unused ticket; end[a]: one past its last ticket */
    int* next = malloc(sizeof(int) * CODES);
    int* end = malloc(sizeof(int) * CODES);
    for (int a = 0; a < CODES; a++) next[a] = end[a] = 0;
    for (int i = m - 1; i >= 0; i--) next[edges[2 * i]] = i;
    for (int i = 0; i < m; i++) end[edges[2 * i]] = i + 1;

    int* stack = malloc(sizeof(int) * (m + 1));
    int* route = malloc(sizeof(int) * (m + 1));
    int top = 0, len = 0;
    stack[top++] = code("HUB");
    while (top > 0) {
        int a = stack[top - 1];
        if (next[a] < end[a]) stack[top++] = edges[2 * next[a]++ + 1]; /* keep walking */
        else route[len++] = stack[--top];                              /* dead end: belongs at the end */
    }

    char** result = malloc(sizeof(char*) * len);
    for (int i = 0; i < len; i++) {
        int c = route[len - 1 - i];
        result[i] = malloc(4);
        result[i][0] = (char)('A' + c / 676);
        result[i][1] = (char)('A' + c / 26 % 26);
        result[i][2] = (char)('A' + c % 26);
        result[i][3] = '\0';
    }
    *returnSize = len;
    free(edges); free(next); free(end); free(stack); free(route);
    return result;
}
