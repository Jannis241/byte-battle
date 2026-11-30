class Solution:
    def sortColors(self, colors: List[int]) -> None:
        counts = [colors.count(v) for v in range(3)]
        i = 0
        for v in range(3):
            for _ in range(counts[v]):
                colors[i] = v
                i += 1
