## Approach 1: Try every move sequence

Recursively try both moves from every step that is not broken and count the sequences that end exactly on step `n`. The number of sequences grows like the Fibonacci numbers – exponentially in `n`.

**Complexity**

- Time: `O(φⁿ)` with `φ ≈ 1.618`
- Space: `O(n)` for the recursion.

## Approach 2: Dynamic programming

Let `ways(i)` be the number of sequences that end on step `i`. The last move into step `i` came either from step `i - 1` or from step `i - 2`, and these two groups do not overlap. Therefore

- `ways(0) = 1`,
- `ways(i) = 0` if step `i` is broken,
- otherwise `ways(i) = ways(i - 1) + ways(i - 2)` (with `ways(-1) = 0`).

The answer is `ways(n)`. Since the result is taken modulo `1 000 000 007`, reduce after every addition. Both summands are then below `1 000 000 007`, so their sum stays below `2 000 000 014` – that still fits into a signed 32-bit integer (maximum `2 147 483 647`), and easily into 64 bits.

Only the last two values are needed, so two variables are enough.

**Complexity**

- Time: `O(n)`
- Space: `O(1)`
