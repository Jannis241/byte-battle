class Solution:
    def countPaths(self, broken: List[bool]) -> int:
        MOD = 1_000_000_007
        two_back, one_back = 0, 1  # ways(-1), ways(0)
        for i in range(1, len(broken)):
            current = 0 if broken[i] else (one_back + two_back) % MOD
            two_back, one_back = one_back, current
        return one_back
