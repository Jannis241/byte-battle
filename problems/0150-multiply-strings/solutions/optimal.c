char* multiplyDigits(char* a, char* b) {
    int n = (int)strlen(a), m = (int)strlen(b);
    int* slots = calloc(n + m, sizeof(int)); /* slots[k]: position k counted from the right */
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) slots[(n - 1 - i) + (m - 1 - j)] += (a[i] - '0') * (b[j] - '0');
    int carry = 0;
    for (int k = 0; k < n + m; k++) { /* one carry pass from the right */
        int total = slots[k] + carry;
        slots[k] = total % 10;
        carry = total / 10;
    }
    int top = n + m - 1;
    while (top > 0 && slots[top] == 0) top--; /* strip leading zeros, keep one digit */
    char* result = malloc(top + 2);
    for (int k = top; k >= 0; k--) result[top - k] = (char)('0' + slots[k]);
    result[top + 1] = '\0';
    free(slots);
    return result;
}
