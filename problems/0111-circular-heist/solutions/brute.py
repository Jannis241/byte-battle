class Solution:
    def robCircle(self, nums: List[int]) -> int:
        n = len(nums)

        def go(i, first_taken, prev_taken):
            if i == n:
                return 0
            best = go(i + 1, first_taken, False)
            last_blocked = i == n - 1 and first_taken and n > 1
            if not prev_taken and not last_blocked:
                best = max(best, nums[i] + go(i + 1, first_taken or i == 0, True))
            return best

        return go(0, False, False)
