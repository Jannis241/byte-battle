class Solution:
    def allOrderings(self, nums: List[int]) -> List[List[int]]:
        n = len(nums)
        result = []
        for code in range(n ** n):
            seq = []
            for _ in range(n):
                seq.append(nums[code % n])
                code //= n
            if len(set(seq)) == n:
                result.append(seq)
        return result
