class Solution:
    def maxTradingProfit(self, prices: List[int]) -> int:
        n = len(prices)
        best = [0] * (n + 2)  # best[i]: best profit from day i on, free to buy
        for i in range(n - 1, -1, -1):
            best[i] = best[i + 1]  # do nothing on day i
            for j in range(i + 1, n):  # buy on day i, sell on day j, rest on day j + 1
                best[i] = max(best[i], prices[j] - prices[i] + best[min(n, j + 2)])
        return best[0]
