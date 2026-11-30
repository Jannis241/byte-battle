## Intuition

Equality of trees is defined recursively, so the check is recursive too – or a traversal that walks both trees **in lockstep**, comparing pairs of nodes at the same position.

## Approach 1: Compare serializations

Serialize both trees in level order including `null` markers and compare the two lists. Correct, but it builds two full copies.

**Complexity**

- Time: `O(n)`
- Space: `O(n)`

## Approach 2: Lockstep traversal

Push the pair `(a, b)`. For each pair taken off the stack:

- both empty → fine, continue;
- exactly one empty, or values differ → `false`;
- otherwise push `(a.left, b.left)` and `(a.right, b.right)`.

If the stack empties, the trees are the same.

**Complexity**

- Time: `O(min(n₁, n₂))` – it stops at the first difference.
- Space: `O(h)`

## Common mistakes

- Comparing only the values in some traversal order: `[1, 2]` and `[1, null, 2]` have the same pre-order values but different shapes.
