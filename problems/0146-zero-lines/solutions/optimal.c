void zeroLines(int** grid, int gridSize, int* gridColSize) {
    int m = gridSize, n = gridColSize[0];
    bool firstRowZero = false, firstColZero = false;
    for (int c = 0; c < n; c++) if (grid[0][c] == 0) firstRowZero = true;
    for (int r = 0; r < m; r++) if (grid[r][0] == 0) firstColZero = true;
    for (int r = 1; r < m; r++) /* the first row and column store the flags */
        for (int c = 1; c < n; c++)
            if (grid[r][c] == 0) grid[r][0] = grid[0][c] = 0;
    for (int r = 1; r < m; r++)
        for (int c = 1; c < n; c++)
            if (grid[r][0] == 0 || grid[0][c] == 0) grid[r][c] = 0;
    if (firstRowZero) for (int c = 0; c < n; c++) grid[0][c] = 0; /* flag holders last */
    if (firstColZero) for (int r = 0; r < m; r++) grid[r][0] = 0;
}
