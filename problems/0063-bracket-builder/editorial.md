## Intuition

A prefix can still be completed to a balanced string exactly when it has never closed more brackets than it opened, and has not used more than `n` opening brackets. If you only ever extend prefixes with this property, every complete string you reach is balanced – no checking, no waste.

## Approach 1: Generate everything, then filter

Generate all `2²ⁿ` strings of `(` and `)` and keep those that are balanced (scan with a counter that must never go negative and ends at 0).

**Complexity**

- Time: `O(2²ⁿ · n)` – about a million strings for `n = 10`, almost all of them unbalanced.
- Space: `O(n)` besides the answer.

## Approach 2: Backtracking with two counters

Build the string recursively with `open` and `close` counters:

- add `(` if `open < n`;
- add `)` if `close < open`;
- when the length reaches `2n`, record the string.

Every branch leads to a valid answer, so the work is proportional to the output: the number of balanced strings is the Catalan number `Cₙ ≈ 4ⁿ / (n^{3/2} √π)` – 16 796 for `n = 10`.

**Complexity**

- Time: `O(Cₙ · n)` = `O(4ⁿ / √n)`
- Space: `O(n)` for the recursion besides the answer.

## Common mistakes

- Allowing `)` whenever `close < n`: that produces strings like `)(`.
- In C, forgetting the terminating `'\0'` of each built string.
