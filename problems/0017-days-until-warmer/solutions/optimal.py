class Solution:
    def daysUntilWarmer(self, temps: List[int]) -> List[int]:
        answer = [0] * len(temps)
        waiting = []
        for i, t in enumerate(temps):
            while waiting and temps[waiting[-1]] < t:
                j = waiting.pop()
                answer[j] = i - j
            waiting.append(i)
        return answer
