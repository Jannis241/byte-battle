void rotateGrid(int** grid, int gridSize, int* gridColSize) {
    int n = gridSize;
    for (int r = 0; r < n; r++) /* transpose: mirror at the main diagonal */
        for (int c = r + 1; c < n; c++) {
            int tmp = grid[r][c];
            grid[r][c] = grid[c][r];
            grid[c][r] = tmp;
        }
    for (int r = 0; r < n; r++) /* then mirror left-right */
        for (int lo = 0, hi = n - 1; lo < hi; lo++, hi--) {
            int tmp = grid[r][lo];
            grid[r][lo] = grid[r][hi];
            grid[r][hi] = tmp;
        }
}
