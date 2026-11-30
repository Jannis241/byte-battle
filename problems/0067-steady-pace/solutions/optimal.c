static bool fast_enough(const int* piles, int n, long long k, long long hours) {
    long long total = 0;
    for (int i = 0; i < n; i++) {
        total += (piles[i] + k - 1) / k;
        if (total > hours) return false;
    }
    return true;
}

int minPace(int* piles, int pilesSize, int hours) {
    long long lo = 1, hi = 1;
    for (int i = 0; i < pilesSize; i++)
        if (piles[i] > hi) hi = piles[i];
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (fast_enough(piles, pilesSize, mid, hours)) hi = mid;
        else lo = mid + 1;
    }
    return (int)lo;
}
