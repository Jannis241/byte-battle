class Solution:
    def maxTradingProfit(self, prices: List[int]) -> int:
        hold, sold, rest = -inf, 0, 0  # best profit in each situation at the end of the day
        for p in prices:
            # simultaneous update: every right-hand side uses yesterday's values
            hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
        return max(sold, rest)
