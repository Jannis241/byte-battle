## Intuition

Asking "where can water from this cell go?" for every cell repeats the same exploration many times. Reversing the direction makes it cheap: **which cells can reach the Blue Sea?** Exactly those that sea water could reach by climbing (moving to neighbours of equal or *greater* height) from the Blue Sea's edges. One multi-source search per sea marks all of them; the answer is the intersection. Reversing edges to turn "many sources, one target" into "one source, many targets" is a useful trick for many graph problems.

## Approach 1: Search from every cell

For each cell, run a DFS that flows downhill and record which seas it touches.

**Complexity**

- Time: `O((m · n)²)` – on a flat island every search visits every cell.
- Space: `O(m · n)`

## Approach 2: Climb from both seas

1. Start a BFS/DFS from all cells of the top row and left column; move to a neighbour if its height is `>=` the current one. Mark the cells in `blue`.
2. Do the same from the bottom row and right column into `green`.
3. Return every cell marked in both.

**Complexity**

- Time: `O(m · n)` – each search visits each cell at most once.
- Space: `O(m · n)`

## Common mistakes

- Using `>` instead of `>=`: water flows over equal heights.
- Forgetting the corner cells, which touch both seas (top-right and bottom-left).
