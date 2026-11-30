class Solution:
    def findWords(self, board: List[List[str]], words: List[str]) -> List[str]:
        rows, cols = len(board), len(board[0])

        def trace(word, r, c, i):
            if board[r][c] != word[i]:
                return False
            if i == len(word) - 1:
                return True
            board[r][c] = '#'
            ok = False
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and trace(word, nr, nc, i + 1):
                    ok = True
                    break
            board[r][c] = word[i]
            return ok

        return [w for w in words if any(trace(w, r, c, 0) for r in range(rows) for c in range(cols))]
