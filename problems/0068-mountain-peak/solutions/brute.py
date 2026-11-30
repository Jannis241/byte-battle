class Solution:
    def peakIndex(self, heights: List[int]) -> int:
        return max(range(len(heights)), key=lambda i: heights[i])
