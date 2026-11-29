#define LRU_MAX_KEY 10000

/* Doubly linked list in arrays; node 0 is a sentinel.
 * next[0] is the least recently used node, prev[0] the most recently used one.
 * where[key] is the node of a key, 0 when the key is absent (keys are 0..10^4). */
typedef struct {
    int capacity;
    int size;
    int *key, *val, *prev, *next;
    int where[LRU_MAX_KEY + 1];
} LRUCache;

static void lru_unlink(LRUCache* c, int i) {
    c->next[c->prev[i]] = c->next[i];
    c->prev[c->next[i]] = c->prev[i];
}

static void lru_push_recent(LRUCache* c, int i) {
    int last = c->prev[0];
    c->next[last] = i;
    c->prev[i] = last;
    c->next[i] = 0;
    c->prev[0] = i;
}

LRUCache* lruCacheCreate(int capacity) {
    LRUCache* c = malloc(sizeof(LRUCache));
    c->capacity = capacity;
    c->size = 0;
    c->key = malloc(sizeof(int) * (capacity + 1));
    c->val = malloc(sizeof(int) * (capacity + 1));
    c->prev = malloc(sizeof(int) * (capacity + 1));
    c->next = malloc(sizeof(int) * (capacity + 1));
    c->prev[0] = c->next[0] = 0;
    memset(c->where, 0, sizeof(c->where));
    return c;
}

int lruCacheGet(LRUCache* obj, int key) {
    int i = obj->where[key];
    if (!i) return -1;
    lru_unlink(obj, i);
    lru_push_recent(obj, i);
    return obj->val[i];
}

void lruCachePut(LRUCache* obj, int key, int value) {
    int i = obj->where[key];
    if (i) {
        obj->val[i] = value;
        lru_unlink(obj, i);
        lru_push_recent(obj, i);
        return;
    }
    if (obj->size == obj->capacity) {
        i = obj->next[0];
        lru_unlink(obj, i);
        obj->where[obj->key[i]] = 0;
    } else {
        i = ++obj->size;
    }
    obj->key[i] = key;
    obj->val[i] = value;
    obj->where[key] = i;
    lru_push_recent(obj, i);
}

void lruCacheFree(LRUCache* obj) {
    free(obj->key);
    free(obj->val);
    free(obj->prev);
    free(obj->next);
    free(obj);
}
