The `m × n` matrix `matrix` has two properties:

- every row is sorted in strictly increasing order, and
- the first value of each row is larger than the last value of the row above.

Return `true` if `target` occurs in the matrix. Use `O(log(m · n))` comparisons.

**Constraints:**

- `1 <= m, n <= 1000` and `m · n <= 10⁵`
- `-10⁹ <= matrix[i][j], target <= 10⁹`
