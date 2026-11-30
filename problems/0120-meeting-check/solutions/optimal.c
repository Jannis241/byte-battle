static int byStart(const void* a, const void* b) {
    int x = (*(int* const*)a)[0], y = (*(int* const*)b)[0];
    return (x > y) - (x < y);
}

bool canAttendAll(int** meetings, int meetingsSize, int* meetingsColSize) {
    (void)meetingsColSize;
    qsort(meetings, meetingsSize, sizeof(int*), byStart);
    for (int i = 1; i < meetingsSize; i++)
        if (meetings[i][0] < meetings[i - 1][1]) return false; /* starts before the previous one ends */
    return true;
}
