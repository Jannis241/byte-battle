/* Nodes live in one growing array; child index 0 means "no child" (0 is the root). */
typedef struct {
    int (*children)[26];
    bool *end;
    int count;
    int capacity;
} PrefixTree;

static int trie_new_node(PrefixTree* t) {
    if (t->count == t->capacity) {
        t->capacity *= 2;
        t->children = realloc(t->children, sizeof(*t->children) * t->capacity);
        t->end = realloc(t->end, sizeof(bool) * t->capacity);
    }
    memset(t->children[t->count], 0, sizeof(*t->children));
    t->end[t->count] = false;
    return t->count++;
}

PrefixTree* prefixTreeCreate(void) {
    PrefixTree* t = malloc(sizeof(PrefixTree));
    t->capacity = 64;
    t->count = 0;
    t->children = malloc(sizeof(*t->children) * t->capacity);
    t->end = malloc(sizeof(bool) * t->capacity);
    trie_new_node(t);
    return t;
}

static int trie_walk(PrefixTree* t, const char* text) {
    int node = 0;
    for (const char* p = text; *p; p++) {
        int next = t->children[node][*p - 'a'];
        if (!next) return -1;
        node = next;
    }
    return node;
}

void prefixTreeInsert(PrefixTree* obj, char* word) {
    int node = 0;
    for (const char* p = word; *p; p++) {
        int c = *p - 'a';
        if (!obj->children[node][c]) {
            int created = trie_new_node(obj);
            obj->children[node][c] = created;
        }
        node = obj->children[node][c];
    }
    obj->end[node] = true;
}

bool prefixTreeContains(PrefixTree* obj, char* word) {
    int node = trie_walk(obj, word);
    return node >= 0 && obj->end[node];
}

bool prefixTreeHasPrefix(PrefixTree* obj, char* prefix) {
    return trie_walk(obj, prefix) >= 0;
}

void prefixTreeFree(PrefixTree* obj) {
    free(obj->children);
    free(obj->end);
    free(obj);
}
