int fewestHops(int* hops, int hopsSize) {
    int used = 0;
    long long end = 0, farthest = 0;
    for (int i = 0; i < hopsSize - 1; i++) {
        if (i + (long long)hops[i] > farthest) farthest = i + (long long)hops[i];
        if (i == end) { /* every index of this level is done: one more hop */
            used++;
            end = farthest;
        }
    }
    return used;
}
