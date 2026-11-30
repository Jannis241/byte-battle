from fractions import Fraction


class Solution:
    def countConvoys(self, target: int, position: List[int], speed: List[int]) -> int:
        cars = sorted(zip(position, speed), reverse=True)
        times = [Fraction(target - p, s) for p, s in cars]
        convoys = 0
        for i in range(len(times)):
            if all(times[i] > times[j] for j in range(i)):
                convoys += 1
        return convoys
