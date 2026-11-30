int maxProduct(int* nums, int numsSize) {
    int best = nums[0], hi = nums[0], lo = nums[0]; /* extremes of runs ending here */
    for (int i = 1; i < numsSize; i++) {
        int x = nums[i], a = x * hi, b = x * lo;
        hi = x;
        if (a > hi) hi = a;
        if (b > hi) hi = b;
        lo = x;
        if (a < lo) lo = a;
        if (b < lo) lo = b;
        if (hi > best) best = hi;
    }
    return best;
}
