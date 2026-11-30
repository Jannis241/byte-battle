class Solution:
    def exist(self, board: List[List[str]], word: str) -> bool:
        # every simple path with len(word) cells, compared letter by letter at the end
        rows, cols = len(board), len(board[0])
        used = set()

        def paths(r, c, letters):
            if len(letters) == len(word):
                return letters == word
            used.add((r, c))
            ok = False
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in used:
                    if paths(nr, nc, letters + board[nr][nc]):
                        ok = True
                        break
            used.discard((r, c))
            return ok

        return any(paths(r, c, board[r][c]) for r in range(rows) for c in range(cols))
