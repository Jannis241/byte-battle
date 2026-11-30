Walls stand in a row at positions `0, 1, …, n − 1`; wall `i` is `walls[i]` metres high. Pick **two** walls: together with the ground between them they form a reservoir that holds water up to the height of the lower wall. The walls in between do not matter – they are thin and let water through.

The amount of water held by walls `i < j` is `min(walls[i], walls[j]) · (j − i)`.

Return the largest amount of water any pair of walls can hold.

**Constraints:**

- `2 <= walls.length <= 10⁵`
- `0 <= walls[i] <= 10⁴`
