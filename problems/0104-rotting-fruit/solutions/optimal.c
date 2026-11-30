int minutesToRot(int** grid, int gridSize, int* gridColSize) {
    int rows = gridSize, cols = gridColSize[0];
    int* queue = malloc(sizeof(int) * rows * cols);
    int head = 0, tail = 0, fresh = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 2) queue[tail++] = r * cols + c;
            else if (grid[r][c] == 1) fresh++;
        }
    static const int dy[4] = {1, -1, 0, 0};
    static const int dx[4] = {0, 0, 1, -1};
    int minutes = 0;
    while (head < tail && fresh > 0) {
        int end = tail; /* one level = one minute */
        for (; head < end; head++) {
            int y = queue[head] / cols, x = queue[head] % cols;
            for (int d = 0; d < 4; d++) {
                int ny = y + dy[d], nx = x + dx[d];
                if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1) {
                    grid[ny][nx] = 2;
                    fresh--;
                    queue[tail++] = ny * cols + nx;
                }
            }
        }
        minutes++;
    }
    free(queue);
    return fresh > 0 ? -1 : minutes;
}
