class Solution:
    def quietHeist(self, loot: List[int]) -> int:
        def go(i: int) -> int:
            if i >= len(loot):
                return 0
            return max(go(i + 1), loot[i] + go(i + 2))

        return go(0)
