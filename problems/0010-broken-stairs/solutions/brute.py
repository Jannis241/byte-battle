class Solution:
    def countPaths(self, broken: List[bool]) -> int:
        n = len(broken) - 1

        def walk(step):
            if step > n or broken[step]:
                return 0
            if step == n:
                return 1
            return walk(step + 1) + walk(step + 2)

        return walk(0) % 1_000_000_007
