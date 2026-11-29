bool isBalanced(char* s) {
    size_t n = strlen(s);
    char *stack = malloc(n + 1);
    size_t top = 0;
    bool ok = true;
    for (size_t i = 0; i < n && ok; i++) {
        char open;
        switch (s[i]) {
            case ')': open = '('; break;
            case ']': open = '['; break;
            case '}': open = '{'; break;
            case '>': open = '<'; break;
            default:
                stack[top++] = s[i];
                continue;
        }
        if (top == 0 || stack[top - 1] != open) ok = false;
        else top--;
    }
    if (top != 0) ok = false;
    free(stack);
    return ok;
}
