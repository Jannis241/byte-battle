class Solution:
    def bothSeas(self, heights: List[List[int]]) -> List[List[int]]:
        rows, cols = len(heights), len(heights[0])
        out = []
        for r0 in range(rows):
            for c0 in range(cols):
                blue = green = False
                seen, stack = {(r0, c0)}, [(r0, c0)]
                while stack and not (blue and green):
                    r, c = stack.pop()
                    blue |= r == 0 or c == 0
                    green |= r == rows - 1 or c == cols - 1
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen and heights[nr][nc] <= heights[r][c]:
                            seen.add((nr, nc))
                            stack.append((nr, nc))
                if blue and green:
                    out.append([r0, c0])
        return out
