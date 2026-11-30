class Solution:
    def canFormRuns(self, hand: List[int], runLength: int) -> bool:
        if len(hand) % runLength:
            return False
        count = Counter(hand)
        for x in sorted(count):
            c = count[x]
            if c:  # the smallest remaining value must start c runs
                for v in range(x, x + runLength):
                    if count[v] < c:
                        return False
                    count[v] -= c
        return True
