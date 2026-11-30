## Intuition

A split is a sequence of decisions: where does the first piece end, where the second, … Backtracking tries each possible end for the current piece, but **only continues if that piece is a palindrome** – this pruning is what makes it efficient. Since the search asks "is `s[i..j]` a palindrome?" many times, a small dynamic-programming table answers it in `O(1)`: backtracking and DP often work together like this.

## Approach 1: Every way to cut

A string of length `n` has `n − 1` gaps; each gap is cut or not – `2ⁿ⁻¹` ways. Check every piece of every way.

**Complexity**

- Time: `O(n · 2ⁿ)`
- Space: `O(n)` besides the answer.

## Approach 2: Backtracking with a palindrome table

1. `isPal[i][j]` is true when `s[i] == s[j]` and (`j − i < 2` or `isPal[i + 1][j − 1]`); fill it for decreasing `i`.
2. `build(start, pieces)`: if `start == n`, record `pieces`; otherwise for every `end` from `start` to `n − 1` with `isPal[start][end]`, append `s[start..end]`, call `build(end + 1)`, remove the piece.

**Complexity**

- Time: `O(n · 2ⁿ)` in the worst case (`"aaaa…"`, where every split is valid) – the size of the answer itself.
- Space: `O(n²)` for the table, `O(n)` for the recursion.

## Common mistakes

- Treating the answer as unordered inside a split – the pieces keep their order.
- Recomputing palindrome checks with slicing in every call: correct, but slower.
