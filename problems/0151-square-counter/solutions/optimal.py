class SquareCounter:

    def __init__(self):
        self.copies = Counter()  # (x, y) -> how often it was added
        self.points = []  # distinct points, for iterating

    def add(self, point: List[int]) -> None:
        p = (point[0], point[1])
        if self.copies[p] == 0:
            self.points.append(p)
        self.copies[p] += 1

    def count(self, point: List[int]) -> int:
        qx, qy = point
        total = 0
        for px, py in self.points:  # p is the corner diagonally opposite q
            if abs(px - qx) == abs(py - qy) != 0:
                total += self.copies[(px, py)] * self.copies[(qx, py)] * self.copies[(px, qy)]
        return total
