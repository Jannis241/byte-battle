/* The same DP as the memoized DFS, computed in topological order (Kahn's algorithm)
   so that long paths need no deep recursion. */
int longestClimb(int** grid, int gridSize, int* gridColSize) {
    int m = gridSize, n = gridColSize[0];
    const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    int* larger = calloc(m * n, sizeof(int)); /* larger neighbours not yet removed */
    int* layer = malloc(sizeof(int) * m * n);
    int* next = malloc(sizeof(int) * m * n);
    int layerSize = 0;
    for (int r = 0; r < m; r++)
        for (int c = 0; c < n; c++) {
            for (int d = 0; d < 4; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] > grid[r][c]) larger[r * n + c]++;
            }
            if (larger[r * n + c] == 0) layer[layerSize++] = r * n + c; /* a path can only end here */
        }
    int length = 0;
    while (layerSize > 0) {
        length++;
        int nextSize = 0;
        for (int i = 0; i < layerSize; i++) {
            int r = layer[i] / n, c = layer[i] % n;
            for (int d = 0; d < 4; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n || grid[nr][nc] >= grid[r][c]) continue;
                if (--larger[nr * n + nc] == 0) next[nextSize++] = nr * n + nc;
            }
        }
        int* tmp = layer; layer = next; next = tmp;
        layerSize = nextSize;
    }
    free(larger); free(layer); free(next);
    return length;
}
