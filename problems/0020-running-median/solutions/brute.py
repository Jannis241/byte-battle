class RunningMedian:

    def __init__(self):
        self.values = []

    def add(self, num: int) -> None:
        self.values.append(num)

    def median(self) -> float:
        s = sorted(self.values)
        n = len(s)
        if n % 2 == 1:
            return float(s[n // 2])
        return (s[n // 2 - 1] + s[n // 2]) / 2
