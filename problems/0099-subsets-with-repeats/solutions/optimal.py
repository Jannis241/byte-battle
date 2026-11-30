class Solution:
    def subsetsWithDup(self, nums: List[int]) -> List[List[int]]:
        nums = sorted(nums)
        out, path = [], []

        def build(start):
            out.append(path[:])
            for i in range(start, len(nums)):
                if i > start and nums[i] == nums[i - 1]:
                    continue  # this value was already tried as the next element
                path.append(nums[i])
                build(i + 1)
                path.pop()

        build(0)
        return out
