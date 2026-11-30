int bestStretch(int* gains, int gainsSize) {
    int cur = gains[0], best = gains[0];
    for (int i = 1; i < gainsSize; i++) {
        cur = cur < 0 ? gains[i] : cur + gains[i];
        if (cur > best) best = cur;
    }
    return best;
}
