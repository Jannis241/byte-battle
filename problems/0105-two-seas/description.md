`heights` is a height map of an island. The **Blue Sea** touches the island's top and left edges, the **Green Sea** its bottom and right edges.

Rain falling on a cell flows to a horizontally or vertically neighbouring cell whose height is **less than or equal** to the current one, and from cells on an edge into the sea that touches that edge.

Return the coordinates `[r, c]` of every cell from which rain can reach **both** seas, in any order.

**Constraints:**

- `1 <= rows, columns <= 200`
- `0 <= heights[r][c] <= 10⁵`
