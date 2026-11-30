class Solution:
    def allOrderings(self, nums: List[int]) -> List[List[int]]:
        n = len(nums)
        result = []
        used = [False] * n
        path = []

        def place() -> None:
            if len(path) == n:
                result.append(path.copy())
                return
            for i in range(n):
                if not used[i]:
                    used[i] = True
                    path.append(nums[i])
                    place()
                    path.pop()
                    used[i] = False

        place()
        return result
