class Solution:
    def isValidSudoku(self, board: List[List[str]]) -> bool:
        def ok(cells):
            digits = [x for x in cells if x != '.']
            return len(digits) == len(set(digits))

        for i in range(9):
            if not ok(board[i]) or not ok([board[r][i] for r in range(9)]):
                return False
        for br in range(3):
            for bc in range(3):
                if not ok([board[br * 3 + r][bc * 3 + c] for r in range(3) for c in range(3)]):
                    return False
        return True
