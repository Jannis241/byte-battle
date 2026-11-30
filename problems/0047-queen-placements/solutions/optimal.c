static int place(unsigned full, unsigned cols, unsigned diag, unsigned anti) {
    if (cols == full) return 1;
    int count = 0;
    unsigned free_cols = full & ~(cols | diag | anti);
    while (free_cols) {
        unsigned bit = free_cols & (0u - free_cols);
        free_cols ^= bit;
        count += place(full, cols | bit, ((diag | bit) << 1) & full, (anti | bit) >> 1);
    }
    return count;
}

int countPlacements(int n) {
    return place((1u << n) - 1, 0, 0, 0);
}
