class SquareCounter:

    def __init__(self):
        self.points = []  # every added copy

    def add(self, point: List[int]) -> None:
        self.points.append((point[0], point[1]))

    def count(self, point: List[int]) -> int:
        qx, qy = point
        total = 0
        for px, py in self.points:  # diagonal corner
            if abs(px - qx) == abs(py - qy) != 0:
                a = sum(1 for p in self.points if p == (qx, py))
                b = sum(1 for p in self.points if p == (px, qy))
                total += a * b
        return total
