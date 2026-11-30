typedef struct {
    int *prices, *spans; /* a stack with strictly decreasing prices */
    int top, cap;
} PriceSpan;

PriceSpan* priceSpanCreate(void) {
    PriceSpan* s = malloc(sizeof(PriceSpan));
    s->cap = 64;
    s->top = 0;
    s->prices = malloc(sizeof(int) * s->cap);
    s->spans = malloc(sizeof(int) * s->cap);
    return s;
}

int priceSpanNext(PriceSpan* obj, int price) {
    int span = 1;
    while (obj->top > 0 && obj->prices[obj->top - 1] <= price) span += obj->spans[--obj->top];
    if (obj->top == obj->cap) {
        obj->cap *= 2;
        obj->prices = realloc(obj->prices, sizeof(int) * obj->cap);
        obj->spans = realloc(obj->spans, sizeof(int) * obj->cap);
    }
    obj->prices[obj->top] = price;
    obj->spans[obj->top++] = span;
    return span;
}

void priceSpanFree(PriceSpan* obj) {
    free(obj->prices);
    free(obj->spans);
    free(obj);
}
