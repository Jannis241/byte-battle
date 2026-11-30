from collections import Counter


class Solution:
    def exist(self, board: List[List[str]], word: str) -> bool:
        rows, cols = len(board), len(board[0])
        have = Counter(ch for row in board for ch in row)
        need = Counter(word)
        if any(have[ch] < k for ch, k in need.items()):
            return False  # not enough of some letter
        if have[word[0]] > have[word[-1]]:
            word = word[::-1]  # start from the rarer end

        def trace(r, c, i):
            if board[r][c] != word[i]:
                return False
            if i == len(word) - 1:
                return True
            board[r][c] = '#'  # mark as used
            found = False
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and trace(nr, nc, i + 1):
                    found = True
                    break
            board[r][c] = word[i]  # unmark
            return found

        return any(trace(r, c, 0) for r in range(rows) for c in range(cols))
