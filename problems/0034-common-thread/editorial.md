## Intuition

Compare the last characters of `a[:i]` and `b[:j]`. If they are equal, they can end the common subsequence: `1 + dp[i−1][j−1]`. If not, at least one of them is not used, so drop one and take the better: `max(dp[i−1][j], dp[i][j−1])`. Each state depends only on smaller prefixes – fill the table row by row.

## Approach 1: Recursion on the first characters

If `a[0] == b[0]`, a longest common subsequence can start with that character: the answer is `1 +` the answer for the rest of both strings. Otherwise at least one of the two first characters is not used, so the answer is the better of dropping `a[0]` and dropping `b[0]`.

Without memory the same suffix pairs are solved many times.

**Complexity**

- Time: `O(2^(m+n))` in the worst case.
- Space: `O(m + n)` for the recursion.

## Approach 2: Dynamic programming over prefixes

Let `best[i][j]` be the length of the longest common subsequence of `a[:i]` and `b[:j]`, with `best[0][j] = best[i][0] = 0`.

- If `a[i−1] == b[j−1]`: `best[i][j] = best[i−1][j−1] + 1` – matching the two last characters is never worse than leaving one of them out.
- Otherwise: `best[i][j] = max(best[i−1][j], best[i][j−1])`.

Fill the table row by row; `best[m][n]` is the answer. As in many two-string problems, one previous row is all you need.

**Complexity**

- Time: `O(m · n)`
- Space: `O(n)` with two rows.

## Common mistakes

- Confusing subsequence with substring: the common characters do not have to be contiguous.
- Using `max(dp[i−1][j], dp[i][j−1]) + 1` when the characters are equal – it must be the diagonal.
- Allocating the table without the extra row and column for empty prefixes.
