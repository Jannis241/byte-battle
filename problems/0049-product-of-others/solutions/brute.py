class Solution:
    def productOfOthers(self, nums: List[int]) -> List[int]:
        answer = []
        for i in range(len(nums)):
            p = 1
            for j, x in enumerate(nums):
                if j != i:
                    p *= x
            answer.append(p)
        return answer
