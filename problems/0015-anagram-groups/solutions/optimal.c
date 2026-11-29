static char **anagram_keys;

static int by_char(const void* a, const void* b) {
    return *(const char*)a - *(const char*)b;
}

static int by_key(const void* a, const void* b) {
    return strcmp(anagram_keys[*(const int*)a], anagram_keys[*(const int*)b]);
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 */
char*** groupAnagrams(char** words, int wordsSize, int* returnSize, int** returnColumnSizes) {
    anagram_keys = malloc(sizeof(char*) * wordsSize);
    int *order = malloc(sizeof(int) * wordsSize);
    for (int i = 0; i < wordsSize; i++) {
        size_t len = strlen(words[i]);
        anagram_keys[i] = malloc(len + 1);
        memcpy(anagram_keys[i], words[i], len + 1);
        qsort(anagram_keys[i], len, 1, by_char);
        order[i] = i;
    }
    qsort(order, wordsSize, sizeof(int), by_key);

    char ***groups = malloc(sizeof(char**) * wordsSize);
    *returnColumnSizes = malloc(sizeof(int) * wordsSize);
    int count = 0;
    for (int start = 0; start < wordsSize;) {
        int end = start;
        while (end < wordsSize && strcmp(anagram_keys[order[end]], anagram_keys[order[start]]) == 0) end++;
        groups[count] = malloc(sizeof(char*) * (end - start));
        for (int j = start; j < end; j++) groups[count][j - start] = words[order[j]];
        (*returnColumnSizes)[count] = end - start;
        count++;
        start = end;
    }
    for (int i = 0; i < wordsSize; i++) free(anagram_keys[i]);
    free(anagram_keys);
    free(order);
    *returnSize = count;
    return groups;
}
