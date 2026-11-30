## Intuition

Look at the **last** characters of the two prefixes. If they are equal, they cost nothing. Otherwise the last edit was an insert, a delete or a replace – each leaves a smaller pair of prefixes. `dp[i][j]` = the cheapest way to turn `source[:i]` into `target[:j]`; the answer is the cheapest of the three smaller states plus one.

## Approach 1: Recursion over the first characters

Compare the first characters. If they are equal, they cost nothing and you continue with the rest of both strings. Otherwise try all three edits – delete from `source`, insert into `source` (i.e. skip a character of `target`), replace – recurse, and take the cheapest plus one.

The same pairs of suffixes are solved again and again, so the running time grows exponentially.

**Complexity**

- Time: `O(3^(m+n))` in the worst case.
- Space: `O(m + n)` for the recursion.

## Approach 2: Dynamic programming over prefixes

Let `cost[i][j]` be the fewest edits that turn the first `i` characters of `source` into the first `j` characters of `target`.

- `cost[i][0] = i` (delete everything), `cost[0][j] = j` (insert everything).
- If `source[i−1] == target[j−1]`, the last characters line up for free: `cost[i][j] = cost[i−1][j−1]`.
- Otherwise the last step was one of the three edits:
  - replace `source[i−1]` by `target[j−1]`: `cost[i−1][j−1] + 1`,
  - delete `source[i−1]`: `cost[i−1][j] + 1`,
  - insert `target[j−1]`: `cost[i][j−1] + 1`,

  and `cost[i][j]` is the smallest of the three.

Fill the table row by row; the answer is `cost[m][n]`. Each row only needs the previous one, so two rows of length `n + 1` are enough.

**Complexity**

- Time: `O(m · n)` – one million cells for two strings of length 1000.
- Space: `O(n)` with two rows.

## Common mistakes

- Forgetting the base cases: turning `i` characters into the empty string costs `i` deletions (and vice versa).
- Adding 1 when the last characters are equal.
- Mixing up which neighbour is insert and which is delete – it does not change the result, but makes the table hard to debug.
