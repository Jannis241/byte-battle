/* All set calls have increasing timestamps, so one global log sorted by time works:
   each key keeps the indices of its entries in an index list (found through a small hash table). */
typedef struct {
    int time;
    char* value;
} Entry;

typedef struct {
    char* key;
    int* idx; /* indices into entries, increasing */
    int count, cap;
} Slot;

typedef struct {
    Entry* entries;
    int count, cap;
    Slot* slots;
    int slotCap; /* power of two */
    int used;
} TimeStore;

static unsigned long hash_str(const char* s) {
    unsigned long h = 1469598103934665603UL;
    while (*s) h = (h ^ (unsigned char)*s++) * 1099511628211UL;
    return h;
}

static Slot* find_slot(TimeStore* t, const char* key, bool create);

static void grow(TimeStore* t) {
    Slot* old = t->slots;
    int oldCap = t->slotCap;
    t->slotCap *= 2;
    t->slots = calloc(t->slotCap, sizeof(Slot));
    for (int i = 0; i < oldCap; i++) {
        if (!old[i].key) continue;
        unsigned long h = hash_str(old[i].key) & (t->slotCap - 1);
        while (t->slots[h].key) h = (h + 1) & (t->slotCap - 1);
        t->slots[h] = old[i];
    }
    free(old);
}

static Slot* find_slot(TimeStore* t, const char* key, bool create) {
    if (create && (t->used + 1) * 2 > t->slotCap) grow(t);
    unsigned long h = hash_str(key) & (t->slotCap - 1);
    while (t->slots[h].key) {
        if (strcmp(t->slots[h].key, key) == 0) return &t->slots[h];
        h = (h + 1) & (t->slotCap - 1);
    }
    if (!create) return NULL;
    Slot* s = &t->slots[h];
    s->key = strdup(key);
    s->cap = 4;
    s->idx = malloc(sizeof(int) * s->cap);
    s->count = 0;
    t->used++;
    return s;
}

TimeStore* timeStoreCreate(void) {
    TimeStore* t = calloc(1, sizeof(TimeStore));
    t->cap = 64;
    t->entries = malloc(sizeof(Entry) * t->cap);
    t->slotCap = 64;
    t->slots = calloc(t->slotCap, sizeof(Slot));
    return t;
}

void timeStoreSet(TimeStore* obj, char* key, char* value, int timestamp) {
    if (obj->count == obj->cap) {
        obj->cap *= 2;
        obj->entries = realloc(obj->entries, sizeof(Entry) * obj->cap);
    }
    obj->entries[obj->count] = (Entry){timestamp, strdup(value)};
    Slot* s = find_slot(obj, key, true);
    if (s->count == s->cap) {
        s->cap *= 2;
        s->idx = realloc(s->idx, sizeof(int) * s->cap);
    }
    s->idx[s->count++] = obj->count++;
}

char* timeStoreGet(TimeStore* obj, char* key, int timestamp) {
    static char empty[1] = "";
    Slot* s = find_slot(obj, key, false);
    if (!s) return empty;
    int lo = 0, hi = s->count; /* first entry with time > timestamp */
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (obj->entries[s->idx[mid]].time <= timestamp) lo = mid + 1;
        else hi = mid;
    }
    return lo == 0 ? empty : obj->entries[s->idx[lo - 1]].value;
}

void timeStoreFree(TimeStore* obj) {
    for (int i = 0; i < obj->count; i++) free(obj->entries[i].value);
    for (int i = 0; i < obj->slotCap; i++) {
        if (obj->slots[i].key) {
            free(obj->slots[i].key);
            free(obj->slots[i].idx);
        }
    }
    free(obj->entries);
    free(obj->slots);
    free(obj);
}
