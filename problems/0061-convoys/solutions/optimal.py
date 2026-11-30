class Solution:
    def countConvoys(self, target: int, position: List[int], speed: List[int]) -> int:
        cars = sorted(zip(position, speed), reverse=True)  # closest to the target first
        convoys = 0
        lead_d, lead_s = 0, 1  # arrival time of the convoy ahead, as distance / speed (0 = none)
        for p, s in cars:
            d = target - p
            # d / s > lead_d / lead_s  <=>  d * lead_s > lead_d * s
            if convoys == 0 or d * lead_s > lead_d * s:
                convoys += 1
                lead_d, lead_s = d, s
        return convoys
