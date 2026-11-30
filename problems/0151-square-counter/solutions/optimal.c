#define SIDE 1001

typedef struct {
    int* copies;   /* copies[x * SIDE + y]: how often (x, y) was added */
    int* points;   /* distinct points as x * SIDE + y, for iterating */
    int size, cap;
} SquareCounter;

SquareCounter* squareCounterCreate(void) {
    SquareCounter* s = malloc(sizeof(SquareCounter));
    s->copies = calloc(SIDE * SIDE, sizeof(int));
    s->cap = 64;
    s->size = 0;
    s->points = malloc(sizeof(int) * s->cap);
    return s;
}

void squareCounterAdd(SquareCounter* obj, int* point, int pointSize) {
    int key = point[0] * SIDE + point[1];
    if (obj->copies[key]++ == 0) {
        if (obj->size == obj->cap) {
            obj->cap *= 2;
            obj->points = realloc(obj->points, sizeof(int) * obj->cap);
        }
        obj->points[obj->size++] = key;
    }
}

int squareCounterCount(SquareCounter* obj, int* point, int pointSize) {
    int qx = point[0], qy = point[1], total = 0;
    for (int i = 0; i < obj->size; i++) { /* p is the corner diagonally opposite q */
        int px = obj->points[i] / SIDE, py = obj->points[i] % SIDE;
        if (px == qx || abs(px - qx) != abs(py - qy)) continue;
        total += obj->copies[px * SIDE + py] * obj->copies[qx * SIDE + py] * obj->copies[px * SIDE + qy];
    }
    return total;
}

void squareCounterFree(SquareCounter* obj) {
    free(obj->copies);
    free(obj->points);
    free(obj);
}
