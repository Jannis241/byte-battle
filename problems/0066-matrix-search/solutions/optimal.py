class Solution:
    def searchMatrix(self, matrix: List[List[int]], target: int) -> bool:
        m, n = len(matrix), len(matrix[0])
        lo, hi = 0, m * n - 1
        while lo <= hi:
            k = (lo + hi) // 2
            value = matrix[k // n][k % n]
            if value == target:
                return True
            if value < target:
                lo = k + 1
            else:
                hi = k - 1
        return False
