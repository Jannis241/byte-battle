class Solution:
    def allSubsets(self, nums: List[int]) -> List[List[int]]:
        subsets = [[]]
        for x in nums:
            subsets += [s + [x] for s in subsets]
        return subsets
