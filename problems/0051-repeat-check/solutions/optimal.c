static int by_value(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

bool hasRepeat(int* nums, int numsSize) {
    int* sorted = malloc(sizeof(int) * numsSize);
    memcpy(sorted, nums, sizeof(int) * numsSize);
    qsort(sorted, numsSize, sizeof(int), by_value);
    bool repeat = false;
    for (int i = 1; i < numsSize && !repeat; i++) repeat = sorted[i] == sorted[i - 1];
    free(sorted);
    return repeat;
}
