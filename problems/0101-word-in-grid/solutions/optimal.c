static bool trace(char** board, int rows, int cols, int r, int c, const char* w, int len, int i) {
    if (board[r][c] != w[i]) return false;
    if (i == len - 1) return true;
    board[r][c] = '#'; /* mark as used */
    bool found = (r > 0 && trace(board, rows, cols, r - 1, c, w, len, i + 1)) ||
                 (r + 1 < rows && trace(board, rows, cols, r + 1, c, w, len, i + 1)) ||
                 (c > 0 && trace(board, rows, cols, r, c - 1, w, len, i + 1)) ||
                 (c + 1 < cols && trace(board, rows, cols, r, c + 1, w, len, i + 1));
    board[r][c] = w[i]; /* unmark */
    return found;
}

bool exist(char** board, int boardSize, int* boardColSize, char* word) {
    int rows = boardSize, cols = boardColSize[0], len = (int)strlen(word);
    int have[128] = {0}, need[128] = {0};
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) have[(int)board[r][c]]++;
    for (int i = 0; i < len; i++) need[(int)word[i]]++;
    for (int i = 0; i < 128; i++)
        if (need[i] > have[i]) return false; /* not enough of some letter */
    char w[16];
    for (int i = 0; i < len; i++) w[i] = word[i];
    if (have[(int)w[0]] > have[(int)w[len - 1]]) /* start from the rarer end */
        for (int i = 0; i < len; i++) w[i] = word[len - 1 - i];
    w[len] = '\0';
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (trace(board, rows, cols, r, c, w, len, 0)) return true;
    return false;
}
