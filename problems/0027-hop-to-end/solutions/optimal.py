class Solution:
    def canReachEnd(self, hops: List[int]) -> bool:
        reach = 0
        for i, h in enumerate(hops):
            if i > reach:
                return False
            reach = max(reach, i + h)
        return True
