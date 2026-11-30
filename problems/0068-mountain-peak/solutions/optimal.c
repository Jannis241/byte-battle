int peakIndex(int* heights, int heightsSize) {
    int lo = 0, hi = heightsSize - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (heights[mid] < heights[mid + 1]) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
