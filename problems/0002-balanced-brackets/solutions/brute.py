class Solution:
    def isBalanced(self, s: str) -> bool:
        previous = None
        while previous != s:
            previous = s
            for pair in ('()', '[]', '{}', '<>'):
                s = s.replace(pair, '')
        return s == ''
