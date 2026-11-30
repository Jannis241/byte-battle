int addBits(int a, int b) {
    /* unsigned 32-bit values wrap around, which is two's complement addition */
    uint32_t x = (uint32_t)a, y = (uint32_t)b;
    while (y != 0) {
        uint32_t carry = (x & y) << 1; /* the carries, moved to where they belong */
        x ^= y;                       /* sum without carries */
        y = carry;
    }
    return (int)x;
}
