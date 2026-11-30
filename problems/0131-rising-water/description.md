`grid` is an `n × n` map of heights; the heights are a permutation of `0 … n² − 1`. Rain starts at time `0`, and at time `t` the water stands at height `t` everywhere.

You start in the top-left cell and can swim to a neighbouring cell (up, down, left, right) at time `t` if **both** cells have a height of at most `t`. Swimming takes no time at all.

Return the **earliest time** at which you can reach the bottom-right cell.

**Constraints:**

- `1 <= n <= 200`
- `grid[r][c]` is a permutation of `0 … n² − 1`.
