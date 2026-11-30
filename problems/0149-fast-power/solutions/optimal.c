long long powerMod(long long base, long long exponent) {
    const long long MOD = 1000000007LL;
    long long result = 1, square = base % MOD;
    while (exponent > 0) {
        if (exponent & 1) result = result * square % MOD; /* this bit of the exponent is set */
        square = square * square % MOD;                   /* x^(2^k) -> x^(2^(k+1)) */
        exponent >>= 1;
    }
    return result;
}
