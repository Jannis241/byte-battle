static int by_value(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

int minRooms(int** meetings, int meetingsSize, int* meetingsColSize) {
    (void)meetingsColSize;
    int *starts = malloc(sizeof(int) * meetingsSize);
    int *ends = malloc(sizeof(int) * meetingsSize);
    for (int i = 0; i < meetingsSize; i++) {
        starts[i] = meetings[i][0];
        ends[i] = meetings[i][1];
    }
    qsort(starts, meetingsSize, sizeof(int), by_value);
    qsort(ends, meetingsSize, sizeof(int), by_value);
    int running = 0, best = 0, j = 0;
    for (int i = 0; i < meetingsSize; i++) {
        while (ends[j] <= starts[i]) {
            running--;
            j++;
        }
        running++;
        if (running > best) best = running;
    }
    free(starts);
    free(ends);
    return best;
}
