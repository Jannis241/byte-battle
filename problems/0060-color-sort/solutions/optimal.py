class Solution:
    def sortColors(self, colors: List[int]) -> None:
        """
        Do not return anything, modify colors in-place instead.
        """
        low, mid, high = 0, 0, len(colors) - 1
        while mid <= high:
            if colors[mid] == 0:
                colors[low], colors[mid] = colors[mid], colors[low]
                low += 1
                mid += 1
            elif colors[mid] == 1:
                mid += 1
            else:
                colors[mid], colors[high] = colors[high], colors[mid]
                high -= 1
