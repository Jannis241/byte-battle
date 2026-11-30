class Solution:
    def partition(self, s: str) -> List[List[str]]:
        n = len(s)
        is_pal = [[False] * n for _ in range(n)]
        for i in range(n - 1, -1, -1):
            for j in range(i, n):
                is_pal[i][j] = s[i] == s[j] and (j - i < 2 or is_pal[i + 1][j - 1])
        out, pieces = [], []

        def build(start):
            if start == n:
                out.append(pieces[:])
                return
            for end in range(start, n):
                if is_pal[start][end]:
                    pieces.append(s[start:end + 1])
                    build(end + 1)
                    pieces.pop()

        build(0)
        return out
