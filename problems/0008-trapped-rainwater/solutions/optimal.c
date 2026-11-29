long long trappedWater(int* heights, int heightsSize) {
    int lo = 0, hi = heightsSize - 1;
    long long leftMax = 0, rightMax = 0, water = 0;
    while (lo < hi) {
        if (heights[lo] <= heights[hi]) {
            if (heights[lo] > leftMax) leftMax = heights[lo];
            water += leftMax - heights[lo];
            lo++;
        } else {
            if (heights[hi] > rightMax) rightMax = heights[hi];
            water += rightMax - heights[hi];
            hi--;
        }
    }
    return water;
}
