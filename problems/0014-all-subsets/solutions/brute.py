class Solution:
    def allSubsets(self, nums: List[int]) -> List[List[int]]:
        result = []
        for size in range(len(nums) + 1):
            for combo in combinations(nums, size):
                result.append(list(combo))
        return result
