class Solution:
    def coinWays(self, amount: int, coins: List[int]) -> int:
        ways = [1] + [0] * amount  # one way to pay 0: no coins
        for c in coins:  # coin types one after another: each combination counted once
            for a in range(c, amount + 1):
                ways[a] += ways[a - c]
        return ways[amount]
