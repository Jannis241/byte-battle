class Solution:
    def cheapestFare(self, n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
        price = [inf] * n  # cheapest price with at most i flights after round i
        price[src] = 0
        for _ in range(k + 1):
            nxt = price[:]  # read only the previous round
            for a, b, p in flights:
                if price[a] + p < nxt[b]:
                    nxt[b] = price[a] + p
            price = nxt
        return price[dst] if price[dst] < inf else -1
