typedef struct {
    int *values;
    int *mins; /* mins[i] = minimum of values[0..i] */
    int size, cap;
} MinStack;

MinStack* minStackCreate(void) {
    MinStack* s = malloc(sizeof(MinStack));
    s->cap = 16;
    s->size = 0;
    s->values = malloc(sizeof(int) * s->cap);
    s->mins = malloc(sizeof(int) * s->cap);
    return s;
}

void minStackPush(MinStack* obj, int val) {
    if (obj->size == obj->cap) {
        obj->cap *= 2;
        obj->values = realloc(obj->values, sizeof(int) * obj->cap);
        obj->mins = realloc(obj->mins, sizeof(int) * obj->cap);
    }
    int low = obj->size > 0 && obj->mins[obj->size - 1] < val ? obj->mins[obj->size - 1] : val;
    obj->values[obj->size] = val;
    obj->mins[obj->size] = low;
    obj->size++;
}

void minStackPop(MinStack* obj) {
    obj->size--;
}

int minStackTop(MinStack* obj) {
    return obj->values[obj->size - 1];
}

int minStackGetMin(MinStack* obj) {
    return obj->mins[obj->size - 1];
}

void minStackFree(MinStack* obj) {
    free(obj->values);
    free(obj->mins);
    free(obj);
}
