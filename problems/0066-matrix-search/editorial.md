## Intuition

Reading the matrix row by row gives one strictly increasing sequence of `m · n` values. You do not need to build it: position `k` of that virtual sequence is the cell `(k / n, k % n)`. Mapping an index to a cell like this lets any one-dimensional algorithm run on a grid.

## Approach 1: Scan every cell

Look at every value.

**Complexity**

- Time: `O(m · n)`
- Space: `O(1)`

## Approach 2: Two binary searches

First binary-search the row whose first value is the largest one `<= target`, then binary-search inside that row.

**Complexity**

- Time: `O(log m + log n)` = `O(log(m · n))`
- Space: `O(1)`

## Approach 3: One binary search over the flattened matrix

Binary-search `k` in `[0, m · n − 1]` and read `matrix[k / n][k % n]` at each step.

**Complexity**

- Time: `O(log(m · n))`
- Space: `O(1)`

## Common mistakes

- Using `k / m` instead of `k / n`: the row index divides by the number of **columns**.
- Searching only the first column to pick a row and forgetting the case where `target` is smaller than every value.
