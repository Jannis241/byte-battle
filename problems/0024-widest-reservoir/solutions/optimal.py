class Solution:
    def maxReservoir(self, walls: List[int]) -> int:
        left, right = 0, len(walls) - 1
        best = 0
        while left < right:
            if walls[left] <= walls[right]:
                best = max(best, walls[left] * (right - left))
                left += 1
            else:
                best = max(best, walls[right] * (right - left))
                right -= 1
        return best
