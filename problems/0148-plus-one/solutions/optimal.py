class Solution:
    def plusOne(self, digits: List[int]) -> List[int]:
        for i in range(len(digits) - 1, -1, -1):
            if digits[i] < 9:
                digits[i] += 1  # the carry stops here
                return digits
            digits[i] = 0  # 9 + 1: write 0, carry on
        return [1] + digits  # every digit was 9
