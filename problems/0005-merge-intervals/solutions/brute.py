class Solution:
    def mergeIntervals(self, intervals: List[List[int]]) -> List[List[int]]:
        items = [list(iv) for iv in intervals]
        changed = True
        while changed:
            changed = False
            for i in range(len(items)):
                for j in range(i + 1, len(items)):
                    a, b = items[i], items[j]
                    if max(a[0], b[0]) <= min(a[1], b[1]):
                        items[i] = [min(a[0], b[0]), max(a[1], b[1])]
                        del items[j]
                        changed = True
                        break
                if changed:
                    break
        return sorted(items)
