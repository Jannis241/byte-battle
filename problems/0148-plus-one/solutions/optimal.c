int* plusOne(int* digits, int digitsSize, int* returnSize) {
    int* result = malloc(sizeof(int) * (digitsSize + 1));
    for (int i = digitsSize - 1; i >= 0; i--) {
        if (digits[i] < 9) { /* the carry stops here */
            memcpy(result, digits, sizeof(int) * digitsSize);
            result[i]++;
            for (int j = i + 1; j < digitsSize; j++) result[j] = 0; /* the 9s behind it */
            *returnSize = digitsSize;
            return result;
        }
    }
    result[0] = 1; /* every digit was 9 */
    for (int j = 1; j <= digitsSize; j++) result[j] = 0;
    *returnSize = digitsSize + 1;
    return result;
}
