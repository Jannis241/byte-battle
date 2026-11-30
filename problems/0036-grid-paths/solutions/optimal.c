int countPaths(int** grid, int gridSize, int* gridColSize) {
    const long long MOD = 1000000007LL;
    int n = gridColSize[0];
    long long *row = calloc(n, sizeof(long long));
    row[0] = 1;
    for (int r = 0; r < gridSize; r++) {
        for (int c = 0; c < n; c++) {
            if (grid[r][c]) row[c] = 0;
            else if (c > 0) row[c] = (row[c] + row[c - 1]) % MOD;
        }
    }
    int result = (int)row[n - 1];
    free(row);
    return result;
}
