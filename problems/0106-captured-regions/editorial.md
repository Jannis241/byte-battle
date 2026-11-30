## Intuition

"Is this region enclosed?" is hard to answer region by region, but its complement is easy: a region **escapes** exactly when it touches the border. So start at the border – flood-fill from every border `O` and mark what you reach as safe. Everything that is still an unmarked `O` afterwards must be enclosed. Starting a search from the "easy" side of the condition is the same reversal as in Two Seas.

## Approach 1: Test every O cell

For every `O`, flood-fill its region and check whether it reaches the border; flip it if not.

**Complexity**

- Time: `O((m · n)²)` – a large enclosed region is explored again from each of its cells.
- Space: `O(m · n)`

## Approach 2: Flood fill from the border

1. For every `O` on the first/last row or column, flood-fill (BFS or iterative DFS) and change reached cells to a temporary mark, e.g. `'S'`.
2. Scan the board: `'O'` → `'X'` (captured), `'S'` → `'O'` (safe).

**Complexity**

- Time: `O(m · n)`
- Space: `O(m · n)` for the stack in the worst case.

## Common mistakes

- Flipping cells during the border search instead of after it.
- Recursive DFS on a 200 × 200 board: a winding region is 40 000 calls deep. Use an explicit stack.
