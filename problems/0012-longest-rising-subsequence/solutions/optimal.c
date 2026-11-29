int longestRising(int* nums, int numsSize) {
    int *tails = malloc(sizeof(int) * numsSize);
    int length = 0;
    for (int k = 0; k < numsSize; k++) {
        int x = nums[k];
        int lo = 0, hi = length; /* first index with tails[i] >= x */
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (tails[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        tails[lo] = x;
        if (lo == length) length++;
    }
    free(tails);
    return length;
}
