class Solution:
    def capture(self, board: List[List[str]]) -> None:
        """
        Do not return anything, modify board in-place instead.
        """
        rows, cols = len(board), len(board[0])
        stack = [(r, c) for r in range(rows) for c in (0, cols - 1)] + [(r, c) for r in (0, rows - 1) for c in range(cols)]
        while stack:
            r, c = stack.pop()
            if 0 <= r < rows and 0 <= c < cols and board[r][c] == 'O':
                board[r][c] = 'S'  # safe: connected to the border
                stack.extend(((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)))
        for row in board:
            for c, ch in enumerate(row):
                row[c] = 'O' if ch == 'S' else 'X'
