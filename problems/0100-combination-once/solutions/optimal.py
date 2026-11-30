class Solution:
    def combinationSum2(self, candidates: List[int], target: int) -> List[List[int]]:
        candidates = sorted(candidates)
        out, path = [], []

        def build(start, remaining):
            if remaining == 0:
                out.append(path[:])
                return
            for i in range(start, len(candidates)):
                if i > start and candidates[i] == candidates[i - 1]:
                    continue  # this value was already tried at this level
                if candidates[i] > remaining:
                    break  # sorted: every later candidate is too large as well
                path.append(candidates[i])
                build(i + 1, remaining - candidates[i])
                path.pop()

        build(0, target)
        return out
