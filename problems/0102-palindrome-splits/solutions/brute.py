class Solution:
    def partition(self, s: str) -> List[List[str]]:
        n = len(s)
        out = []
        for mask in range(1 << (n - 1)):  # bit i set: cut after position i
            pieces, start = [], 0
            for i in range(n):
                if i == n - 1 or mask >> i & 1:
                    pieces.append(s[start:i + 1])
                    start = i + 1
            if all(p == p[::-1] for p in pieces):
                out.append(pieces)
        return out
