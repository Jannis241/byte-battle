class Solution:
    def combinationSum(self, candidates: List[int], target: int) -> List[List[int]]:
        candidates = sorted(candidates)
        out, path = [], []

        def build(start, remaining):
            if remaining == 0:
                out.append(path[:])
                return
            for i in range(start, len(candidates)):
                c = candidates[i]
                if c > remaining:
                    break  # sorted: every later candidate is too large as well
                path.append(c)
                build(i, remaining - c)  # i again: the same candidate may be reused
                path.pop()

        build(0, target)
        return out
