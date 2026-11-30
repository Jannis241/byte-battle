double medianOfTwo(int* a, int aSize, int* b, int bSize) {
    if (aSize > bSize) {
        int* t = a;
        a = b;
        b = t;
        int s = aSize;
        aSize = bSize;
        bSize = s;
    }
    long long m = aSize, n = bSize, half = (m + n + 1) / 2;
    long long lo = 0, hi = m;
    for (;;) {
        long long i = (lo + hi) / 2, j = half - i;
        long long aLeft = i > 0 ? a[i - 1] : LLONG_MIN;
        long long aRight = i < m ? a[i] : LLONG_MAX;
        long long bLeft = j > 0 ? b[j - 1] : LLONG_MIN;
        long long bRight = j < n ? b[j] : LLONG_MAX;
        if (aLeft > bRight) hi = i - 1;
        else if (bLeft > aRight) lo = i + 1;
        else {
            long long left = aLeft > bLeft ? aLeft : bLeft;
            if ((m + n) % 2) return (double)left;
            long long right = aRight < bRight ? aRight : bRight;
            return (left + right) / 2.0;
        }
    }
}
