class Solution:
    def cheapestFare(self, n: int, flights: List[List[int]], src: int, dst: int, k: int) -> int:
        out = [[] for _ in range(n)]
        for a, b, p in flights:
            out[a].append((b, p))
        best = inf

        def go(city, cost, flights_left):
            nonlocal best
            if city == dst:
                best = min(best, cost)
                return
            if flights_left == 0:
                return
            for nxt, p in out[city]:
                go(nxt, cost + p, flights_left - 1)

        go(src, 0, k + 1)
        return best if best < inf else -1
