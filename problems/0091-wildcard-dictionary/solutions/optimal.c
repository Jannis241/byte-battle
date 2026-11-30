/* Trie nodes in one growing array; child index 0 means "no child" (0 is the root). */
typedef struct {
    int (*children)[26];
    bool* end;
    int count;
    int capacity;
} WordDictionary;

static int wd_new_node(WordDictionary* d) {
    if (d->count == d->capacity) {
        d->capacity *= 2;
        d->children = realloc(d->children, sizeof(*d->children) * d->capacity);
        d->end = realloc(d->end, sizeof(bool) * d->capacity);
    }
    memset(d->children[d->count], 0, sizeof(*d->children));
    d->end[d->count] = false;
    return d->count++;
}

WordDictionary* wordDictionaryCreate(void) {
    WordDictionary* d = malloc(sizeof(WordDictionary));
    d->capacity = 64;
    d->count = 0;
    d->children = malloc(sizeof(*d->children) * d->capacity);
    d->end = malloc(sizeof(bool) * d->capacity);
    wd_new_node(d);
    return d;
}

void wordDictionaryAddWord(WordDictionary* obj, char* word) {
    int node = 0;
    for (const char* p = word; *p; p++) {
        int c = *p - 'a';
        if (!obj->children[node][c]) {
            int created = wd_new_node(obj);
            obj->children[node][c] = created;
        }
        node = obj->children[node][c];
    }
    obj->end[node] = true;
}

static bool wd_dfs(WordDictionary* d, int node, const char* p) {
    for (; *p; p++) {
        if (*p == '.') {
            for (int c = 0; c < 26; c++) {
                int child = d->children[node][c];
                if (child && wd_dfs(d, child, p + 1)) return true;
            }
            return false;
        }
        node = d->children[node][*p - 'a'];
        if (!node) return false;
    }
    return d->end[node];
}

bool wordDictionarySearch(WordDictionary* obj, char* pattern) {
    return wd_dfs(obj, 0, pattern);
}

void wordDictionaryFree(WordDictionary* obj) {
    free(obj->children);
    free(obj->end);
    free(obj);
}
