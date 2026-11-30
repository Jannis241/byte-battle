int maxAreaOfIsland(int** grid, int gridSize, int* gridColSize) {
    int rows = gridSize, cols = gridColSize[0], best = 0;
    int* stack = malloc(sizeof(int) * rows * cols);
    static const int dy[4] = {1, -1, 0, 0};
    static const int dx[4] = {0, 0, 1, -1};
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 1) continue;
            int top = 0, area = 0;
            grid[r][c] = 0; /* mark when pushing */
            stack[top++] = r * cols + c;
            while (top > 0) {
                int cell = stack[--top], y = cell / cols, x = cell % cols;
                area++;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1) {
                        grid[ny][nx] = 0;
                        stack[top++] = ny * cols + nx;
                    }
                }
            }
            if (area > best) best = area;
        }
    }
    free(stack);
    return best;
}
