/**
 * Note: The returned array must be malloced, assume caller calls free().
 */
int* daysUntilWarmer(int* temps, int tempsSize, int* returnSize) {
    int *answer = calloc(tempsSize, sizeof(int));
    int *waiting = malloc(sizeof(int) * tempsSize);
    int top = 0;
    for (int i = 0; i < tempsSize; i++) {
        while (top > 0 && temps[waiting[top - 1]] < temps[i]) {
            int j = waiting[--top];
            answer[j] = i - j;
        }
        waiting[top++] = i;
    }
    free(waiting);
    *returnSize = tempsSize;
    return answer;
}
