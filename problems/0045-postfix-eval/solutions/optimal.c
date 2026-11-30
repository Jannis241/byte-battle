int evaluate(char** tokens, int tokensSize) {
    long long* stack = malloc(sizeof(long long) * tokensSize);
    int top = 0;
    for (int i = 0; i < tokensSize; i++) {
        const char* t = tokens[i];
        if (t[1] == '\0' && (t[0] == '+' || t[0] == '-' || t[0] == '*' || t[0] == '/')) {
            long long b = stack[--top];
            long long a = stack[--top];
            long long r;
            switch (t[0]) {
            case '+': r = a + b; break;
            case '-': r = a - b; break;
            case '*': r = a * b; break;
            default: r = a / b; /* C truncates towards zero */
            }
            stack[top++] = r;
        } else {
            stack[top++] = atoll(t);
        }
    }
    int result = (int)stack[0];
    free(stack);
    return result;
}
