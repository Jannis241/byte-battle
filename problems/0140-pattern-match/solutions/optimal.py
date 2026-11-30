class Solution:
    def matchesPattern(self, s: str, p: str) -> bool:
        n, m = len(s), len(p)
        # match[i][j]: s[:i] matches p[:j]
        match = [[False] * (m + 1) for _ in range(n + 1)]
        match[0][0] = True
        for j in range(2, m + 1):
            match[0][j] = p[j - 1] == '*' and match[0][j - 2]  # x*y*... can match ""
        for i in range(1, n + 1):
            for j in range(1, m + 1):
                if p[j - 1] == '*':
                    match[i][j] = match[i][j - 2] or (  # the unit matches nothing ...
                        p[j - 2] in ('.', s[i - 1]) and match[i - 1][j]  # ... or one more letter
                    )
                else:
                    match[i][j] = p[j - 1] in ('.', s[i - 1]) and match[i - 1][j - 1]
        return match[n][m]
