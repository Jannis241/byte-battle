class Solution:
    def courseOrder(self, n: int, prerequisites: List[List[int]]) -> List[int]:
        # repeatedly take the smallest course whose prerequisites are all taken
        taken = [False] * n
        order = []
        while len(order) < n:
            progress = False
            for c in range(n):
                if not taken[c] and all(taken[b] for a, b in prerequisites if a == c):
                    taken[c] = True
                    order.append(c)
                    progress = True
                    break
            if not progress:
                return []
        return order
