int countIslands(char** grid, int gridSize, int* gridColSize) {
    int rows = gridSize, cols = gridColSize[0];
    int *queue = malloc(sizeof(int) * rows * cols);
    int islands = 0;
    static const int dy[4] = {1, -1, 0, 0};
    static const int dx[4] = {0, 0, 1, -1};
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != '1') continue;
            islands++;
            grid[r][c] = '0';
            int head = 0, tail = 0;
            queue[tail++] = r * cols + c;
            while (head < tail) {
                int cell = queue[head++];
                int y = cell / cols, x = cell % cols;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == '1') {
                        grid[ny][nx] = '0';
                        queue[tail++] = ny * cols + nx;
                    }
                }
            }
        }
    }
    free(queue);
    return islands;
}
