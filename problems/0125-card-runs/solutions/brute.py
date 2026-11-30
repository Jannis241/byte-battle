class Solution:
    def canFormRuns(self, hand: List[int], runLength: int) -> bool:
        cards = list(hand)
        while cards:
            x = min(cards)
            for v in range(x, x + runLength):
                if v not in cards:
                    return False
                cards.remove(v)
        return True
