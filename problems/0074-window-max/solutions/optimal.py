from collections import deque


class Solution:
    def windowMax(self, nums: List[int], k: int) -> List[int]:
        window = deque()  # indices, values decreasing from front to back
        out = []
        for i, x in enumerate(nums):
            while window and nums[window[-1]] <= x:
                window.pop()
            window.append(i)
            if window[0] <= i - k:
                window.popleft()
            if i >= k - 1:
                out.append(nums[window[0]])
        return out
