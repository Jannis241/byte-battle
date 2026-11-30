class Solution:
    def leastInterval(self, tasks: List[str], n: int) -> int:
        counts = {}
        for t in tasks:
            counts[t] = counts.get(t, 0) + 1
        ready = {t: 0 for t in counts}  # earliest time unit each kind may run
        time, left = 0, len(tasks)
        while left:
            best = None
            for t, c in counts.items():
                if c and ready[t] <= time and (best is None or c > counts[best]):
                    best = t
            if best is not None:
                counts[best] -= 1
                ready[best] = time + n + 1
                left -= 1
            time += 1
        return time
