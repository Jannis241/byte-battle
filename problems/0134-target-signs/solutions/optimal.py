class Solution:
    def signWays(self, nums: List[int], target: int) -> int:
        total = sum(nums)
        if abs(target) > total or (total + target) % 2:
            return 0
        p = (total + target) // 2  # the numbers with a plus sign must add up to p
        ways = [1] + [0] * p
        for x in nums:
            for s in range(p, x - 1, -1):  # downwards: each number is used at most once
                ways[s] += ways[s - x]
        return ways[p]
