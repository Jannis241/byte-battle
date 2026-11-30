/* Trie in arrays: next[node][letter] (0 = none), the word ending at a node, and how many
   words below a node are not found yet (0 = the branch can be skipped). */
typedef struct {
    int (*next)[26];
    int* word;
    int* pending;
    int count, cap;
} Trie;

static int trie_add(Trie* t) {
    if (t->count == t->cap) {
        t->cap *= 2;
        t->next = realloc(t->next, sizeof(*t->next) * t->cap);
        t->word = realloc(t->word, sizeof(int) * t->cap);
        t->pending = realloc(t->pending, sizeof(int) * t->cap);
    }
    memset(t->next[t->count], 0, sizeof(*t->next));
    t->word[t->count] = -1;
    t->pending[t->count] = 0;
    return t->count++;
}

typedef struct {
    char** board;
    int rows, cols;
    char** words;
    char** found;
    int foundCount;
    Trie* t;
} Hunt;

static int hunt(Hunt* h, int r, int c, int parent) {
    char ch = h->board[r][c];
    if (ch == '#') return 0;
    int node = h->t->next[parent][ch - 'a'];
    if (!node || h->t->pending[node] == 0) return 0;
    int own = 0;
    if (h->t->word[node] >= 0) {
        const char* w = h->words[h->t->word[node]];
        size_t len = strlen(w);
        char* copy = malloc(len + 1);
        memcpy(copy, w, len + 1);
        h->found[h->foundCount++] = copy;
        h->t->word[node] = -1;
        h->t->pending[node]--;
        own = 1;
    }
    h->board[r][c] = '#';
    int below = 0;
    if (r > 0) below += hunt(h, r - 1, c, node);
    if (r + 1 < h->rows) below += hunt(h, r + 1, c, node);
    if (c > 0) below += hunt(h, r, c - 1, node);
    if (c + 1 < h->cols) below += hunt(h, r, c + 1, node);
    h->board[r][c] = ch;
    h->t->pending[node] -= below;
    return own + below;
}

/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
char** findWords(char** board, int boardSize, int* boardColSize, char** words, int wordsSize, int* returnSize) {
    Trie t = {malloc(sizeof(*t.next) * 64), malloc(sizeof(int) * 64), malloc(sizeof(int) * 64), 0, 64};
    trie_add(&t);
    for (int i = 0; i < wordsSize; i++) {
        int node = 0;
        for (const char* p = words[i]; *p; p++) {
            int c = *p - 'a';
            if (!t.next[node][c]) {
                int created = trie_add(&t);
                t.next[node][c] = created;
            }
            node = t.next[node][c];
            t.pending[node]++;
        }
        t.word[node] = i;
    }
    Hunt h = {board, boardSize, boardColSize[0], words, malloc(sizeof(char*) * (wordsSize > 0 ? wordsSize : 1)), 0, &t};
    for (int r = 0; r < h.rows; r++)
        for (int c = 0; c < h.cols; c++) hunt(&h, r, c, 0);
    free(t.next);
    free(t.word);
    free(t.pending);
    *returnSize = h.foundCount;
    return h.found;
}
