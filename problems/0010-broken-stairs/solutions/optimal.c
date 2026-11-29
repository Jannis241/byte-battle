int countPaths(bool* broken, int brokenSize) {
    const long long MOD = 1000000007LL;
    long long twoBack = 0, oneBack = 1;
    for (int i = 1; i < brokenSize; i++) {
        long long current = broken[i] ? 0 : (oneBack + twoBack) % MOD;
        twoBack = oneBack;
        oneBack = current;
    }
    return (int)oneBack;
}
