class KthLargest:

    def __init__(self, k: int, nums: List[int]):
        self.k = k
        self.values = list(nums)

    def add(self, val: int) -> int:
        self.values.append(val)
        self.values.sort()
        return self.values[-self.k]
