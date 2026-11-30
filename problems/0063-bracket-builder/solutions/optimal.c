static void build(int n, int open, int close, char* path, int len, char*** out, int* count, int* cap) {
    if (len == 2 * n) {
        if (*count == *cap) {
            *cap *= 2;
            *out = realloc(*out, sizeof(char*) * *cap);
        }
        (*out)[*count] = malloc(2 * n + 1);
        memcpy((*out)[*count], path, 2 * n);
        (*out)[*count][2 * n] = '\0';
        (*count)++;
        return;
    }
    if (open < n) {
        path[len] = '(';
        build(n, open + 1, close, path, len + 1, out, count, cap);
    }
    if (close < open) {
        path[len] = ')';
        build(n, open, close + 1, path, len + 1, out, count, cap);
    }
}

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
char** buildBrackets(int n, int* returnSize) {
    int cap = 16, count = 0;
    char** out = malloc(sizeof(char*) * cap);
    char path[21];
    build(n, 0, 0, path, 0, &out, &count, &cap);
    *returnSize = count;
    return out;
}
