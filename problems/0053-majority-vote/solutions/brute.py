class Solution:
    def majority(self, votes: List[int]) -> int:
        n = len(votes)
        for v in votes:
            if sum(1 for w in votes if w == v) > n // 2:
                return v
        return votes[0]
