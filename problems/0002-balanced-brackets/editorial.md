## Approach 1: Remove matching neighbours

In a balanced string there is always at least one adjacent pair such as `()` or `<>`. Removing it keeps the rest balanced. So we can repeatedly delete every adjacent matching pair until nothing changes; the string was balanced exactly when it ends up empty.

Each round scans the whole string, and a deeply nested string like `((((…))))` needs `n / 2` rounds.

**Complexity**

- Time: `O(n²)`
- Space: `O(n)` for the shrinking copies of the string.

## Approach 2: Stack

Read the string from left to right and keep the still-open brackets on a stack:

- an opening bracket is pushed;
- a closing bracket must match the bracket on top of the stack. If the stack is empty or the top is a different kind, the string is not balanced. Otherwise pop.

At the end, the string is balanced exactly when the stack is empty.

Why the top of the stack? The rule says a closing bracket closes the most recently opened bracket that is still open – and that is precisely the last element pushed and not yet popped.

**Complexity**

- Time: `O(n)` – every character is pushed and popped at most once.
- Space: `O(n)` in the worst case (only opening brackets).
