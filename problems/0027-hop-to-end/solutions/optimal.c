bool canReachEnd(int* hops, int hopsSize) {
    long long reach = 0;
    for (int i = 0; i < hopsSize; i++) {
        if (i > reach) return false;
        if (i + (long long)hops[i] > reach) reach = i + (long long)hops[i];
    }
    return true;
}
