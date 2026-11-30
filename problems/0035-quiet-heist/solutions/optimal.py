class Solution:
    def quietHeist(self, loot: List[int]) -> int:
        take = skip = 0
        for x in loot:
            take, skip = skip + x, max(take, skip)
        return max(take, skip)
