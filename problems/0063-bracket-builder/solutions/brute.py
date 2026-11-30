class Solution:
    def buildBrackets(self, n: int) -> List[str]:
        out = []
        for mask in range(1 << (2 * n)):
            s = ''.join('(' if mask >> i & 1 else ')' for i in range(2 * n))
            depth = 0
            for ch in s:
                depth += 1 if ch == '(' else -1
                if depth < 0:
                    break
            if depth == 0:
                out.append(s)
        return out
