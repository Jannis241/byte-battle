## Approach 1: Walk and turn

Walk through the matrix in the current direction and remember visited cells in a second matrix. When the next cell is outside the matrix or already visited, turn clockwise (right → down → left → up). After `m · n` steps every cell has been visited.

**Complexity**

- Time: `O(m · n)`
- Space: `O(m · n)` for the visited marks.

## Approach 2: Shrinking borders

Without extra memory, keep the borders of the part that is still unvisited: rows `top..bottom` and columns `left..right`. One round of the spiral is:

1. the top row from `left` to `right`, then `top += 1`;
2. the right column from `top` to `bottom`, then `right -= 1`;
3. if `top <= bottom`: the bottom row from `right` to `left`, then `bottom -= 1`;
4. if `left <= right`: the left column from `bottom` to `top`, then `left += 1`.

Repeat while `top <= bottom` and `left <= right`. The checks in steps 3 and 4 matter for the last ring: when only one row (or column) is left, walking "back" along it would visit its cells a second time.

**Complexity**

- Time: `O(m · n)`
- Space: `O(1)` besides the answer.
