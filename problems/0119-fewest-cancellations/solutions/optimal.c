static int byEnd(const void* a, const void* b) {
    int x = (*(int* const*)a)[1], y = (*(int* const*)b)[1];
    return (x > y) - (x < y);
}

int fewestCancellations(int** meetings, int meetingsSize, int* meetingsColSize) {
    (void)meetingsColSize;
    qsort(meetings, meetingsSize, sizeof(int*), byEnd); /* earliest end first */
    int kept = 0;
    long long freeAt = -1;
    for (int i = 0; i < meetingsSize; i++) {
        if (meetings[i][0] >= freeAt) {
            kept++;
            freeAt = meetings[i][1];
        }
    }
    return meetingsSize - kept;
}
