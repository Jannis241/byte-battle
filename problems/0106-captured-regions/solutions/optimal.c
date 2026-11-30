void capture(char** board, int boardSize, int* boardColSize) {
    int rows = boardSize, cols = boardColSize[0];
    int* stack = malloc(sizeof(int) * (rows * cols + 2 * (rows + cols)));
    int top = 0;
    for (int r = 0; r < rows; r++) {
        stack[top++] = r * cols;
        stack[top++] = r * cols + cols - 1;
    }
    for (int c = 0; c < cols; c++) {
        stack[top++] = c;
        stack[top++] = (rows - 1) * cols + c;
    }
    while (top > 0) {
        int cell = stack[--top], r = cell / cols, c = cell % cols;
        if (board[r][c] != 'O') continue;
        board[r][c] = 'S'; /* safe: connected to the border */
        if (r > 0 && board[r - 1][c] == 'O') stack[top++] = cell - cols;
        if (r + 1 < rows && board[r + 1][c] == 'O') stack[top++] = cell + cols;
        if (c > 0 && board[r][c - 1] == 'O') stack[top++] = cell - 1;
        if (c + 1 < cols && board[r][c + 1] == 'O') stack[top++] = cell + 1;
    }
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) board[r][c] = board[r][c] == 'S' ? 'O' : 'X';
    free(stack);
}
