class Solution:
    def evaluate(self, tokens: List[str]) -> int:
        items = list(tokens)
        while len(items) > 1:
            i = next(k for k, tok in enumerate(items) if tok in ('+', '-', '*', '/'))
            a, b, op = int(items[i - 2]), int(items[i - 1]), items[i]
            if op == '+':
                r = a + b
            elif op == '-':
                r = a - b
            elif op == '*':
                r = a * b
            else:
                r = int(a / b)
            items[i - 2:i + 1] = [str(r)]
        return int(items[0])
