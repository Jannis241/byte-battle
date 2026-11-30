/* Marks in seen[] every cell that water from the start cells can climb to. */
static void climb(int** h, int rows, int cols, const int* starts, int count, char* seen, int* stack) {
    int top = 0;
    for (int i = 0; i < count; i++) {
        if (!seen[starts[i]]) {
            seen[starts[i]] = 1;
            stack[top++] = starts[i];
        }
    }
    static const int dy[4] = {1, -1, 0, 0};
    static const int dx[4] = {0, 0, 1, -1};
    while (top > 0) {
        int cell = stack[--top], r = cell / cols, c = cell % cols;
        for (int d = 0; d < 4; d++) {
            int nr = r + dy[d], nc = c + dx[d];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            int next = nr * cols + nc;
            if (!seen[next] && h[nr][nc] >= h[r][c]) {
                seen[next] = 1;
                stack[top++] = next;
            }
        }
    }
}

/**
 * Return an array of arrays of size *returnSize.
 * The sizes of the arrays are returned as *returnColumnSizes array.
 * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().
 */
int** bothSeas(int** heights, int heightsSize, int* heightsColSize, int* returnSize, int** returnColumnSizes) {
    int rows = heightsSize, cols = heightsColSize[0], cells = rows * cols;
    char* blue = calloc(cells, 1);
    char* green = calloc(cells, 1);
    int* stack = malloc(sizeof(int) * cells);
    int* starts = malloc(sizeof(int) * (rows + cols));
    int count = 0;
    for (int c = 0; c < cols; c++) starts[count++] = c;
    for (int r = 0; r < rows; r++) starts[count++] = r * cols;
    climb(heights, rows, cols, starts, count, blue, stack);
    count = 0;
    for (int c = 0; c < cols; c++) starts[count++] = (rows - 1) * cols + c;
    for (int r = 0; r < rows; r++) starts[count++] = r * cols + cols - 1;
    climb(heights, rows, cols, starts, count, green, stack);
    int** out = malloc(sizeof(int*) * cells);
    *returnColumnSizes = malloc(sizeof(int) * cells);
    int n = 0;
    for (int i = 0; i < cells; i++) {
        if (blue[i] && green[i]) {
            out[n] = malloc(sizeof(int) * 2);
            out[n][0] = i / cols;
            out[n][1] = i % cols;
            (*returnColumnSizes)[n++] = 2;
        }
    }
    free(blue);
    free(green);
    free(stack);
    free(starts);
    *returnSize = n;
    return out;
}
