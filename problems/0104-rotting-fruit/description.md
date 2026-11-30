Each cell of `grid` is empty (`0`), holds a fresh fruit (`1`) or a rotten fruit (`2`). Every minute, each fresh fruit that is horizontally or vertically **next to** a rotten fruit becomes rotten.

Return the number of minutes until no fresh fruit is left, or `-1` if some fresh fruit never rots.

**Constraints:**

- `1 <= rows, columns <= 200`
- `grid[r][c]` is `0`, `1` or `2`
