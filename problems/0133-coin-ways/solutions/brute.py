class Solution:
    def coinWays(self, amount: int, coins: List[int]) -> int:
        def count(i, rest):
            if rest == 0:
                return 1
            if i == len(coins) or rest < 0:
                return 0
            # use one more coin i, or move on to the next coin type
            return count(i, rest - coins[i]) + count(i + 1, rest)

        return count(0, amount)
