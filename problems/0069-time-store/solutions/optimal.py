from bisect import bisect_right


class TimeStore:

    def __init__(self):
        self.times = {}   # key -> timestamps (increasing)
        self.values = {}  # key -> values in the same order

    def set(self, key: str, value: str, timestamp: int) -> None:
        self.times.setdefault(key, []).append(timestamp)
        self.values.setdefault(key, []).append(value)

    def get(self, key: str, timestamp: int) -> str:
        times = self.times.get(key)
        if not times:
            return ""
        i = bisect_right(times, timestamp)  # first entry later than timestamp
        return self.values[key][i - 1] if i > 0 else ""
