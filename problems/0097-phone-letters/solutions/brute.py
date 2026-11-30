KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}


class Solution:
    def letterCombinations(self, digits: str) -> List[str]:
        if not digits:
            return []
        words = ['']
        for d in digits:
            words = [w + letter for w in words for letter in KEYS[d]]
        return words
