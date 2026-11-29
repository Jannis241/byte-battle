/* Quickselect with three-way partitioning and a pseudo-random pivot. */
static unsigned int kth_seed = 2463534242u;

static unsigned int kth_rand(void) {
    kth_seed ^= kth_seed << 13;
    kth_seed ^= kth_seed >> 17;
    kth_seed ^= kth_seed << 5;
    return kth_seed;
}

int kthLargest(int* nums, int numsSize, int k) {
    int lo = 0, hi = numsSize - 1;
    int target = k - 1; /* index in descending order */
    while (1) {
        int pivot = nums[lo + (int)(kth_rand() % (unsigned)(hi - lo + 1))];
        /* [lo, lt) > pivot, [lt, i) == pivot, (gt, hi] < pivot */
        int lt = lo, i = lo, gt = hi;
        while (i <= gt) {
            if (nums[i] > pivot) {
                int t = nums[i]; nums[i] = nums[lt]; nums[lt] = t;
                lt++; i++;
            } else if (nums[i] < pivot) {
                int t = nums[i]; nums[i] = nums[gt]; nums[gt] = t;
                gt--;
            } else {
                i++;
            }
        }
        if (target < lt) hi = lt - 1;
        else if (target > gt) lo = gt + 1;
        else return pivot;
    }
}
