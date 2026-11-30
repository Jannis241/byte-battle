class Solution:
    def maxPopScore(self, nums: List[int]) -> int:
        def go(row):
            if not row:
                return 0
            best = 0
            for i in range(len(row)):  # pop balloon i next
                left = row[i - 1] if i > 0 else 1
                right = row[i + 1] if i + 1 < len(row) else 1
                best = max(best, left * row[i] * right + go(row[:i] + row[i + 1:]))
            return best

        return go(nums)
