long long mirrorBits(long long n) {
    uint32_t x = (uint32_t)n, result = 0;
    for (int i = 0; i < 32; i++) { /* exactly 32 steps: leading zeros matter */
        result = (result << 1) | (x & 1u); /* append x's lowest bit */
        x >>= 1;
    }
    return (long long)result;
}
