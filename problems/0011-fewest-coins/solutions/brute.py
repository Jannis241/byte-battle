class Solution:
    def fewestCoins(self, coins: List[int], amount: int) -> int:
        # breadth-first search: level = number of coins used
        if amount == 0:
            return 0
        seen = {0}
        frontier = [0]
        used = 0
        while frontier:
            used += 1
            nxt = []
            for a in frontier:
                for c in coins:
                    b = a + c
                    if b == amount:
                        return used
                    if b < amount and b not in seen:
                        seen.add(b)
                        nxt.append(b)
            frontier = nxt
        return -1
