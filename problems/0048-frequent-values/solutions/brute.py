class Solution:
    def topFrequent(self, nums: List[int], k: int) -> List[int]:
        distinct = list(set(nums))
        counted = [(nums.count(v), v) for v in distinct]
        counted.sort(reverse=True)
        return [v for _, v in counted[:k]]
