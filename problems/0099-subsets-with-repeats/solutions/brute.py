class Solution:
    def subsetsWithDup(self, nums: List[int]) -> List[List[int]]:
        nums = sorted(nums)
        seen = set()
        for mask in range(1 << len(nums)):
            seen.add(tuple(nums[i] for i in range(len(nums)) if mask >> i & 1))
        return [list(s) for s in seen]
