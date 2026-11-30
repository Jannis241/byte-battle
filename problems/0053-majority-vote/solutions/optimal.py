class Solution:
    def majority(self, votes: List[int]) -> int:
        candidate, count = 0, 0
        for v in votes:
            if count == 0:
                candidate = v
            count += 1 if v == candidate else -1
        return candidate
