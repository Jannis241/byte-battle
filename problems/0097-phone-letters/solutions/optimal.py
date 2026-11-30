KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}


class Solution:
    def letterCombinations(self, digits: str) -> List[str]:
        if not digits:
            return []
        out, path = [], []

        def build(i):
            if i == len(digits):
                out.append(''.join(path))
                return
            for letter in KEYS[digits[i]]:
                path.append(letter)
                build(i + 1)
                path.pop()

        build(0)
        return out
