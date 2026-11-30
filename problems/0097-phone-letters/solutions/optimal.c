static const char* KEYS[10] = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};

static void build(const char* digits, int n, char* path, int i, char** out, int* count) {
    if (i == n) {
        out[*count] = malloc(n + 1);
        memcpy(out[*count], path, n + 1);
        (*count)++;
        return;
    }
    for (const char* letter = KEYS[digits[i] - '0']; *letter; letter++) {
        path[i] = *letter;
        build(digits, n, path, i + 1, out, count);
    }
}

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
char** letterCombinations(char* digits, int* returnSize) {
    int n = (int)strlen(digits), total = n ? 1 : 0;
    for (int i = 0; i < n; i++) total *= (int)strlen(KEYS[digits[i] - '0']);
    char** out = malloc(sizeof(char*) * (total ? total : 1));
    char path[8] = {0};
    int count = 0;
    if (n) build(digits, n, path, 0, out, &count);
    *returnSize = count;
    return out;
}
