class Solution:
    def shortestChain(self, start: str, goal: str, words: List[str]) -> int:
        if goal not in set(words):
            return 0
        L = len(start)
        buckets = {}
        for w in words:
            for i in range(L):
                buckets.setdefault(w[:i] + '*' + w[i + 1:], []).append(w)
        seen = {start}
        level = [start]
        length = 1
        while level:
            length += 1
            nxt = []
            for w in level:
                for i in range(L):
                    key = w[:i] + '*' + w[i + 1:]
                    for v in buckets.pop(key, ()):
                        if v == goal:
                            return length
                        if v not in seen:
                            seen.add(v)
                            nxt.append(v)
            level = nxt
        return 0
